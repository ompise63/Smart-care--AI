"""SmartCare AI assistant service with Gemini integration, Demo mode, and medical safety guardrails."""

import logging
import re
from typing import List, Tuple

import httpx
from sqlalchemy.orm import Session

from app.config import get_settings
from app.models.hospital import Department, Doctor, FAQ
from app.schemas.hospital import ChatHistoryMessage, ChatRequest, ChatResponse

logger = logging.getLogger("smartcare.ai")

MEDICAL_DISCLAIMER = (
    "Medical Disclaimer: SmartCare AI provides general hospital information only. "
    "It does not provide medical advice, diagnosis, or prescriptions. "
    "For medical concerns, consult a qualified doctor. In an emergency, call 112 / 108 immediately."
)

EMERGENCY_PATTERNS = [
    r"\bchest\s*pain\b",
    r"\bheart\s*attack\b",
    r"\bcan'?t\s*breathe\b",
    r"\bdifficulty\s*breathing\b",
    r"\bshortness\s*of\s*breath\b",
    r"\bsevere\s*bleeding\b",
    r"\bunconscious\b",
    r"\bfainted\b",
    r"\bstroke\b",
    r"\bseizure\b",
    r"\bsuicid(e|al)\b",
    r"\bself[- ]harm\b",
    r"\bpoison(ing)?\b",
    r"\boverdose\b",
    r"\bparalysis\b",
    r"\bslurred\s*speech\b",
]

DIAGNOSIS_OR_RX_PATTERNS = [
    r"\bdiagnos(e|is)\b",
    r"\bwhat\s+disease\b",
    r"\bprescrib(e|ption)\b",
    r"\bwhich\s+medicine\b",
    r"\bwhat\s+medicine\b",
    r"\btablet\s+for\b",
    r"\bdosage\b",
    r"\bchange\s+(my\s+)?medication\b",
    r"\bstop\s+(taking\s+)?(my\s+)?medicine\b",
]


def _matches_any(text: str, patterns: List[str]) -> bool:
    lowered = text.lower()
    return any(re.search(pattern, lowered) for pattern in patterns)


def _build_hospital_context(db: Session) -> str:
    """Serialize approved hospital records from SQLite into a strict grounding context."""
    departments = db.query(Department).order_by(Department.name).all()
    doctors = db.query(Doctor).order_by(Doctor.name).all()
    faqs = db.query(FAQ).order_by(FAQ.id).all()

    dept_lines = [
        f"- {d.name} | Location: {d.floor_location} | Hours: {d.opd_hours} | Ext: {d.phone_extension} | Services: {d.services_summary}"
        for d in departments
    ]
    doctor_lines = [
        f"- {doc.name} ({doc.qualification}) | Dept: {doc.department.name if doc.department else 'General'} | Specialty: {doc.specialty} | Languages: {doc.languages_spoken} | Days: {doc.consultation_days} | Hours: {doc.consultation_hours}"
        for doc in doctors
    ]
    faq_lines = [f"- Q: {f.question} A: {f.answer}" for f in faqs]

    return (
        "APPROVED HOSPITAL INFORMATION (DEMO PILOT DATA - DO NOT INVENT ANYTHING OUTSIDE THIS LIST):\n\n"
        "Hospital Name: SmartCare Multispecialty Hospital (Pilot Demo)\n"
        "Emergency Helpline: 112 / 108 (India National Emergency) | Hospital Emergency Desk: Ext. 108 (24/7)\n"
        "Main Reception / Human Staff Helpdesk: +91-800-000-0100 (Demo) | Ground Floor Main Lobby\n"
        "24/7 Pharmacy & Registration: Ground Floor, Main Lobby\n"
        "Diagnostic Lab: Block A, Ground Floor | Radiology (X-Ray/Ultrasound): Block B, Ground Floor\n\n"
        "DEPARTMENTS:\n"
        + "\n".join(dept_lines)
        + "\n\nDOCTORS:\n"
        + "\n".join(doctor_lines)
        + "\n\nFAQS & POLICIES:\n"
        + "\n".join(faq_lines)
    )


def _build_system_prompt(context: str, language_name: str) -> str:
    return (
        "You are SmartCare AI, a helpful, polite hospital front-desk assistant.\n"
        f"Respond clearly in {language_name}. If the user writes in another language, prioritize {language_name} as selected.\n\n"
        "STRICT SAFETY & ACCURACY RULES:\n"
        "1. NEVER diagnose diseases, prescribe medicines, or recommend starting/stopping/changing any medication.\n"
        "2. If the user describes urgent/emergency symptoms, immediately instruct them to call 112/108 or go to the nearest Emergency Department.\n"
        "3. Use ONLY the approved hospital information provided below for hospital-specific facts. "
        "NEVER invent doctors, departments, prices, fees, lab charges, opening hours, or real-time appointment slot availability.\n"
        "4. If information (such as consultation fees or live slot availability) is not in the approved context, clearly say it is not available in the demo system and direct the user to human hospital staff.\n"
        "5. Clarify that online appointment forms submit an Appointment Request, not an instant confirmed booking, until hospital staff confirm.\n"
        "6. Keep answers concise, structured, and easy for patients and visitors to read.\n\n"
        f"{context}"
    )


async def _call_gemini(
    api_key: str,
    model: str,
    system_prompt: str,
    message: str,
    history: List[ChatHistoryMessage],
) -> Tuple[bool, str]:
    """Call Google Gemini generateContent REST API."""
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    contents = []
    for item in history[-8:]:
        role = "user" if item.role == "user" else "model"
        contents.append({"role": role, "parts": [{"text": item.content}]})
    contents.append({"role": "user", "parts": [{"text": message}]})

    payload = {
        "system_instruction": {"parts": [{"text": system_prompt}]},
        "contents": contents,
        "generationConfig": {
            "temperature": 0.3,
            "maxOutputTokens": 600,
        },
    }

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            response = await client.post(
                url,
                params={"key": api_key},
                json=payload,
            )
        if response.status_code != 200:
            logger.warning("Gemini API returned status %s", response.status_code)
            return False, ""
        data = response.json()
        candidates = data.get("candidates", [])
        if not candidates:
            return False, ""
        parts = candidates[0].get("content", {}).get("parts", [])
        text = "".join(part.get("text", "") for part in parts).strip()
        return bool(text), text
    except Exception as exc:
        logger.warning("Gemini API call failed: %s", type(exc).__name__)
        return False, ""


def _generate_demo_response(db: Session, message: str, language_name: str) -> Tuple[str, List[str]]:
    """Generate a grounded Demo AI Mode response from SQLite when GEMINI_API_KEY is not set."""
    q = message.lower()
    departments = db.query(Department).all()
    doctors = db.query(Doctor).all()

    matched_dept = next((d for d in departments if d.name.lower() in q), None)
    if matched_dept:
        dept_docs = [doc.name for doc in doctors if doc.department_id == matched_dept.id]
        docs_text = ", ".join(dept_docs) if dept_docs else "Duty specialists (see staff desk)"
        reply = (
            f"[Demo AI Mode — {language_name} selected]\n\n"
            f"**{matched_dept.name} Department (Demo Data)**\n"
            f"- Location: {matched_dept.floor_location}\n"
            f"- OPD Hours: {matched_dept.opd_hours}\n"
            f"- Extension: {matched_dept.phone_extension}\n"
            f"- Services: {matched_dept.services_summary}\n"
            f"- Sample Doctors: {docs_text}\n\n"
            "Would you like to submit an Appointment Request for this department?"
        )
        return reply, ["Request Appointment", "View Doctors", "Talk to Staff"]

    if any(word in q for word in ["doctor", "specialist", "dr.", "physician"]):
        sample_list = "\n".join(
            f"- {doc.name} — {doc.department.name if doc.department else ''} ({doc.consultation_days}, {doc.consultation_hours})"
            for doc in doctors[:5]
        )
        reply = (
            f"[Demo AI Mode — {language_name} selected]\n\n"
            "Here are sample doctors listed in our demo hospital directory:\n"
            f"{sample_list}\n\n"
            "You can view the full Doctors directory on the page or submit an Appointment Request for staff confirmation."
        )
        return reply, ["View All Doctors", "Request Appointment"]

    if any(word in q for word in ["appointment", "book", "slot", "schedule", "visit"]):
        reply = (
            f"[Demo AI Mode — {language_name} selected]\n\n"
            "To request an appointment:\n"
            "1. Open the **Appointment Request** section.\n"
            "2. Enter your name, mobile number, preferred department, doctor (optional), date, and time.\n"
            "3. Submit the form to receive a unique **Request ID**.\n\n"
            "Note: Submitting the form sends a request to hospital staff; an authorised staff member will confirm your final slot."
        )
        return reply, ["Go to Appointment Form", "View Departments"]

    if any(word in q for word in ["hour", "timing", "open", "visiting", "time"]):
        reply = (
            f"[Demo AI Mode — {language_name} selected]\n\n"
            "**Demo Hospital Hours:**\n"
            "- General OPD: Mon - Sat, 8:00 AM - 8:00 PM\n"
            "- General Ward Visiting: Daily, 4:00 PM - 7:00 PM\n"
            "- ICU Visiting: 11:00 AM - 12:00 PM & 5:00 PM - 6:00 PM (immediate family)\n"
            "- Emergency Medicine & Pharmacy: Open 24/7"
        )
        return reply, ["Emergency Info", "Hospital Services"]

    if any(word in q for word in ["where", "floor", "direction", "locate", "pharmacy", "lab", "x-ray", "radiology"]):
        reply = (
            f"[Demo AI Mode — {language_name} selected]\n\n"
            "**Demo Hospital Navigation:**\n"
            "- Main Reception, Registration & 24/7 Pharmacy: Ground Floor, Main Lobby\n"
            "- Emergency Medicine (Red Zone): Main Entrance, Ground Floor\n"
            "- Diagnostic Lab: Block A, Ground Floor\n"
            "- Radiology (X-Ray / Ultrasound): Block B, Ground Floor\n"
            "- Cardiology (Block A, 2F), Neurology (Block A, 3F), Orthopedics (Block B, 1F), Pediatrics (Block B, 2F), Gynecology (Block B, 3F)."
        )
        return reply, ["View Departments", "Contact Helpdesk"]

    if any(word in q for word in ["price", "cost", "fee", "charge", "bill"]):
        reply = (
            f"[Demo AI Mode — {language_name} selected]\n\n"
            "Consultation fees and procedure charges are not published in this pilot demo. "
            "Please contact our human helpdesk at +91-800-000-0100 (Demo) or visit the Ground Floor Billing Desk for exact tariff details."
        )
        return reply, ["Contact Helpdesk", "Request Appointment"]

    reply = (
        f"[Demo AI Mode — {language_name} selected]\n\n"
        "Hello! I am **SmartCare AI** (currently running in Demo Mode because `GEMINI_API_KEY` is not configured on the server).\n\n"
        "I can help you with:\n"
        "- Hospital departments & floor directions\n"
        "- Sample doctor schedules\n"
        "- OPD & visiting hours\n"
        "- How to submit an Appointment Request\n"
        "- Emergency contact information\n\n"
        "Please ask a question or pick one of the quick suggestions below."
    )
    return reply, ["Departments & Floors", "OPD & Visiting Hours", "Request Appointment", "Emergency Info"]


async def generate_chat_reply(db: Session, payload: ChatRequest) -> ChatResponse:
    """Process a chat message through safety guardrails, then Gemini API or Demo Mode."""
    text = payload.message.strip()

    # 1. Immediate emergency symptom escalation
    if _matches_any(text, EMERGENCY_PATTERNS):
        return ChatResponse(
            reply=(
                "URGENT SAFETY NOTICE: The symptoms you mentioned may require immediate emergency medical attention. "
                "Please do NOT wait for an online chat or appointment.\n\n"
                "- Call **112** or **108** (Emergency Ambulance) immediately, OR\n"
                "- Go directly to the nearest **Emergency Department** (Main Entrance, Ground Floor Red Zone — 24/7).\n"
                "- You can also reach our Emergency Desk at **Ext. 108** or human staff at **+91-800-000-0100 (Demo)**."
            ),
            mode="safety_escalation",
            language_code=payload.language_code,
            language_name=payload.language_name,
            disclaimer=MEDICAL_DISCLAIMER,
            is_emergency_escalation=True,
            suggested_actions=["Emergency Info", "Contact Helpdesk"],
        )

    # 2. Diagnosis / Prescription / Medication change guardrail
    if _matches_any(text, DIAGNOSIS_OR_RX_PATTERNS):
        return ChatResponse(
            reply=(
                "I cannot diagnose medical conditions, prescribe medicines, or recommend changing your medication. "
                "Please consult a qualified doctor for personalized medical advice.\n\n"
                "If you would like, I can help you find the right hospital department or submit an Appointment Request "
                "for review by our hospital staff."
            ),
            mode="safety_escalation",
            language_code=payload.language_code,
            language_name=payload.language_name,
            disclaimer=MEDICAL_DISCLAIMER,
            is_emergency_escalation=False,
            suggested_actions=["Request Appointment", "View Departments", "Talk to Staff"],
        )

    settings = get_settings()
    if settings.gemini_api_key.strip():
        context = _build_hospital_context(db)
        system_prompt = _build_system_prompt(context, payload.language_name)
        ok, ai_text = await _call_gemini(
            api_key=settings.gemini_api_key.strip(),
            model=settings.gemini_model,
            system_prompt=system_prompt,
            message=text,
            history=payload.history,
        )
        if ok:
            return ChatResponse(
                reply=ai_text,
                mode="ai",
                language_code=payload.language_code,
                language_name=payload.language_name,
                disclaimer=MEDICAL_DISCLAIMER,
                is_emergency_escalation=False,
                suggested_actions=["Request Appointment", "View Departments"],
            )

    demo_reply, suggestions = _generate_demo_response(db, text, payload.language_name)
    return ChatResponse(
        reply=demo_reply,
        mode="demo",
        language_code=payload.language_code,
        language_name=payload.language_name,
        disclaimer=MEDICAL_DISCLAIMER,
        is_emergency_escalation=False,
        suggested_actions=suggestions,
    )
