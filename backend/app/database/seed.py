"""Idempotent database initialization and sample demo data seeding."""

from sqlalchemy.orm import Session

from app.database.session import Base, engine
from app.models.hospital import Department, Doctor, FAQ


SAMPLE_DEPARTMENTS = [
    {
        "name": "Cardiology",
        "slug": "cardiology",
        "description": "Demo Department: Comprehensive heart and vascular care including ECG, echocardiography, stress testing, and preventive cardiology consultations.",
        "floor_location": "Block A, 2nd Floor (Wing East)",
        "opd_hours": "Mon - Sat: 9:00 AM - 5:00 PM (Demo Hours)",
        "phone_extension": "Ext. 2101",
        "services_summary": "ECG, 2D Echo, TMT Stress Test, Hypertension Clinic, Preventive Heart Checkup",
        "is_emergency": False,
        "is_demo": True,
    },
    {
        "name": "Neurology",
        "slug": "neurology",
        "description": "Demo Department: Evaluation and management of brain, spine, and nerve disorders including headache, stroke follow-up, and epilepsy care.",
        "floor_location": "Block A, 3rd Floor (Wing North)",
        "opd_hours": "Mon - Sat: 9:30 AM - 4:30 PM (Demo Hours)",
        "phone_extension": "Ext. 2204",
        "services_summary": "EEG, Nerve Conduction Study, Migraine Clinic, Stroke Rehabilitation Guidance",
        "is_emergency": False,
        "is_demo": True,
    },
    {
        "name": "Orthopedics",
        "slug": "orthopedics",
        "description": "Demo Department: Bone, joint, fracture, and sports injury care with physiotherapy coordination and joint wellness clinics.",
        "floor_location": "Block B, 1st Floor",
        "opd_hours": "Mon - Sat: 9:00 AM - 6:00 PM (Demo Hours)",
        "phone_extension": "Ext. 2302",
        "services_summary": "Fracture Care, Joint Pain Clinic, Sports Injury Assessment, Physiotherapy Referral",
        "is_emergency": False,
        "is_demo": True,
    },
    {
        "name": "Pediatrics",
        "slug": "pediatrics",
        "description": "Demo Department: Child-friendly outpatient care for infants, children, and adolescents including growth tracking and immunizations.",
        "floor_location": "Block B, 2nd Floor (Child Care Wing)",
        "opd_hours": "Mon - Sat: 8:30 AM - 6:00 PM (Demo Hours)",
        "phone_extension": "Ext. 2401",
        "services_summary": "Well-Baby Clinic, Immunization Schedule, Pediatric Nutrition, Adolescent Health",
        "is_emergency": False,
        "is_demo": True,
    },
    {
        "name": "Dermatology",
        "slug": "dermatology",
        "description": "Demo Department: Skin, hair, and nail consultations addressing allergies, infections, eczema, and general dermatological care.",
        "floor_location": "Block A, 1st Floor",
        "opd_hours": "Mon - Fri: 10:00 AM - 5:00 PM (Demo Hours)",
        "phone_extension": "Ext. 2503",
        "services_summary": "Skin Allergy Clinic, Pediatric Dermatology, Hair & Scalp Care, Minor Procedures",
        "is_emergency": False,
        "is_demo": True,
    },
    {
        "name": "General Medicine",
        "slug": "general-medicine",
        "description": "Demo Department: Primary adult healthcare, fever and infection evaluation, diabetes and thyroid management, and annual health checkups.",
        "floor_location": "Main Building, Ground Floor",
        "opd_hours": "Mon - Sun: 8:00 AM - 8:00 PM (Demo Hours)",
        "phone_extension": "Ext. 2005",
        "services_summary": "Primary Consultation, Diabetes & BP Clinic, Preventive Health Packages, Fever Clinic",
        "is_emergency": False,
        "is_demo": True,
    },
    {
        "name": "Gynecology",
        "slug": "gynecology",
        "description": "Demo Department: Women's health, antenatal and postnatal care, preventive screenings, and reproductive wellness consultations.",
        "floor_location": "Block B, 3rd Floor",
        "opd_hours": "Mon - Sat: 9:00 AM - 5:00 PM (Demo Hours)",
        "phone_extension": "Ext. 2602",
        "services_summary": "Antenatal Care, Women's Wellness Screening, Maternity Guidance, Adolescent Gynecology",
        "is_emergency": False,
        "is_demo": True,
    },
    {
        "name": "Emergency Medicine",
        "slug": "emergency-medicine",
        "description": "Demo Department: 24/7 urgent triage, trauma stabilization, acute chest pain/stroke response, and ambulance coordination.",
        "floor_location": "Main Entrance, Ground Floor (Red Zone)",
        "opd_hours": "Open 24/7 (Every Day)",
        "phone_extension": "Emergency Desk: Ext. 108 / 112",
        "services_summary": "24/7 Triage, Trauma Care, Acute Cardiac & Stroke Stabilization, Ambulance Coordination",
        "is_emergency": True,
        "is_demo": True,
    },
]

SAMPLE_DOCTORS = [
    {
        "name": "Dr. Aarav Kulkarni (Demo)",
        "qualification": "MD, DM (Cardiology)",
        "specialty": "Interventional & Preventive Cardiology",
        "department_name": "Cardiology",
        "experience_years": 14,
        "languages_spoken": "English, Hindi, Marathi",
        "consultation_days": "Mon, Wed, Fri, Sat",
        "consultation_hours": "9:30 AM - 1:30 PM",
    },
    {
        "name": "Dr. Meera Nair (Demo)",
        "qualification": "MD, DNB (Cardiology)",
        "specialty": "Non-Invasive Cardiology & Heart Failure",
        "department_name": "Cardiology",
        "experience_years": 10,
        "languages_spoken": "English, Malayalam, Hindi, Tamil",
        "consultation_days": "Tue, Thu, Sat",
        "consultation_hours": "2:00 PM - 5:00 PM",
    },
    {
        "name": "Dr. Rohan Deshmukh (Demo)",
        "qualification": "MD, DM (Neurology)",
        "specialty": "Stroke & Headache Disorders",
        "department_name": "Neurology",
        "experience_years": 12,
        "languages_spoken": "English, Hindi, Marathi",
        "consultation_days": "Mon - Fri",
        "consultation_hours": "10:00 AM - 2:00 PM",
    },
    {
        "name": "Dr. Kavita Iyer (Demo)",
        "qualification": "MS (Orthopedics)",
        "specialty": "Joint Care & Sports Injuries",
        "department_name": "Orthopedics",
        "experience_years": 11,
        "languages_spoken": "English, Tamil, Hindi, Kannada",
        "consultation_days": "Mon, Tue, Thu, Sat",
        "consultation_hours": "9:30 AM - 4:00 PM",
    },
    {
        "name": "Dr. Vikram Singhania (Demo)",
        "qualification": "MD (Pediatrics)",
        "specialty": "General Pediatrics & Immunizations",
        "department_name": "Pediatrics",
        "experience_years": 9,
        "languages_spoken": "English, Hindi, Punjabi",
        "consultation_days": "Mon - Sat",
        "consultation_hours": "9:00 AM - 1:00 PM",
    },
    {
        "name": "Dr. Ananya Chatterjee (Demo)",
        "qualification": "MD (Dermatology)",
        "specialty": "Clinical & Pediatric Dermatology",
        "department_name": "Dermatology",
        "experience_years": 8,
        "languages_spoken": "English, Bengali, Hindi",
        "consultation_days": "Mon, Wed, Fri",
        "consultation_hours": "10:30 AM - 4:30 PM",
    },
    {
        "name": "Dr. Rajeshwar Rao (Demo)",
        "qualification": "MD (General Medicine)",
        "specialty": "Internal Medicine & Diabetes Care",
        "department_name": "General Medicine",
        "experience_years": 16,
        "languages_spoken": "English, Telugu, Hindi",
        "consultation_days": "Mon - Sat",
        "consultation_hours": "8:30 AM - 1:30 PM",
    },
    {
        "name": "Dr. Farida Begum (Demo)",
        "qualification": "MS (Obstetrics & Gynecology)",
        "specialty": "Antenatal & Women's Wellness",
        "department_name": "Gynecology",
        "experience_years": 13,
        "languages_spoken": "English, Urdu, Hindi",
        "consultation_days": "Mon - Sat",
        "consultation_hours": "10:00 AM - 3:00 PM",
    },
    {
        "name": "Dr. Siddharth Patel (Demo)",
        "qualification": "MD (Emergency Medicine)",
        "specialty": "Acute Trauma & Emergency Triage",
        "department_name": "Emergency Medicine",
        "experience_years": 10,
        "languages_spoken": "English, Gujarati, Hindi",
        "consultation_days": "Rotational 24/7 Shifts",
        "consultation_hours": "24/7 Emergency Coverage",
    },
]

SAMPLE_FAQS = [
    {
        "category": "Visiting Hours",
        "question": "What are the hospital OPD and general visiting hours? (Demo)",
        "answer": "Demo Policy: General OPD hours are 8:00 AM to 8:00 PM (Monday to Saturday). General ward visiting hours are 4:00 PM to 7:00 PM daily. ICU visiting is restricted to 11:00 AM - 12:00 PM and 5:00 PM - 6:00 PM for immediate family only. Emergency Medicine operates 24/7.",
    },
    {
        "category": "Appointments",
        "question": "Does submitting the online form confirm my appointment immediately?",
        "answer": "No. SmartCare submits an Appointment Request to our hospital front-desk team. You will receive a unique Request ID, and an authorised hospital staff member will review and confirm your final slot by phone or SMS.",
    },
    {
        "category": "Emergency",
        "question": "What should I do in case of chest pain, breathing difficulty, or severe injury?",
        "answer": "Do not wait for an online appointment or chatbot reply. Call emergency services (112 / 108 in India) immediately or go directly to the nearest Emergency Department (Main Entrance, Ground Floor Red Zone in our demo hospital layout).",
    },
    {
        "category": "Hospital Navigation",
        "question": "Where is the Pharmacy, Laboratory, and Radiology located? (Demo)",
        "answer": "Demo Layout: The 24/7 Pharmacy and Registration Desk are on the Ground Floor near the Main Lobby. Sample Collection / Diagnostic Lab is in Block A, Ground Floor. X-Ray & Ultrasound (Radiology) are in Block B, Ground Floor.",
    },
    {
        "category": "Documents",
        "question": "What documents should I bring for an OPD visit?",
        "answer": "Please bring a valid photo ID, any previous medical reports or prescriptions, current medication list, and your Appointment Request ID if you submitted one online.",
    },
    {
        "category": "Multilingual & Voice",
        "question": "Which languages does SmartCare support?",
        "answer": "SmartCare supports English plus all 22 languages in the Eighth Schedule of the Indian Constitution for text interaction. Browser speech-to-text and text-to-speech availability depends on your device and browser voices.",
    },
]


def init_db_and_seed(db: Session) -> None:
    """Create tables if needed and seed demo departments, doctors, and FAQs once."""
    Base.metadata.create_all(bind=engine)

    if db.query(Department).count() == 0:
        dept_map = {}
        for item in SAMPLE_DEPARTMENTS:
            dept = Department(**item)
            db.add(dept)
            db.flush()
            dept_map[dept.name] = dept.id

        for doc in SAMPLE_DOCTORS:
            dept_id = dept_map.get(doc["department_name"])
            if dept_id:
                db.add(
                    Doctor(
                        name=doc["name"],
                        qualification=doc["qualification"],
                        specialty=doc["specialty"],
                        department_id=dept_id,
                        experience_years=doc["experience_years"],
                        languages_spoken=doc["languages_spoken"],
                        consultation_days=doc["consultation_days"],
                        consultation_hours=doc["consultation_hours"],
                        is_demo=True,
                    )
                )

    if db.query(FAQ).count() == 0:
        for faq in SAMPLE_FAQS:
            db.add(FAQ(**faq, is_demo=True))

    db.commit()
