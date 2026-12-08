"""Automated API tests for SmartCare FastAPI backend."""

from fastapi.testclient import TestClient
import pytest

from app.config import get_settings
from app.database.seed import init_db_and_seed
from app.database.session import SessionLocal
from app.main import app


@pytest.fixture(scope="module")
def client():
    db = SessionLocal()
    try:
        init_db_and_seed(db)
    finally:
        db.close()
    with TestClient(app) as c:
        yield c


def test_root_and_health(client):
    r_root = client.get("/")
    assert r_root.status_code == 200
    assert r_root.json()["status"] == "running"

    r_health = client.get("/health")
    assert r_health.status_code == 200
    assert r_health.json()["status"] == "healthy"


def test_departments_and_doctors_and_faqs(client):
    depts = client.get("/api/departments")
    assert depts.status_code == 200
    dept_names = {d["name"] for d in depts.json()}
    for expected in [
        "Cardiology",
        "Neurology",
        "Orthopedics",
        "Pediatrics",
        "Dermatology",
        "General Medicine",
        "Gynecology",
        "Emergency Medicine",
    ]:
        assert expected in dept_names

    docs = client.get("/api/doctors")
    assert docs.status_code == 200
    assert len(docs.json()) >= 8

    faqs = client.get("/api/faqs")
    assert faqs.status_code == 200
    assert len(faqs.json()) >= 5


def test_chat_demo_and_safety_guardrails(client):
    # Normal hospital query
    r_info = client.post(
        "/api/chat",
        json={"message": "Where is Cardiology?", "language_code": "en", "language_name": "English"},
    )
    assert r_info.status_code == 200
    data = r_info.json()
    assert data["mode"] in ("demo", "ai")
    assert "Cardiology" in data["reply"]

    # Emergency escalation
    r_emerg = client.post(
        "/api/chat",
        json={"message": "I have severe chest pain and difficulty breathing", "language_code": "en", "language_name": "English"},
    )
    assert r_emerg.status_code == 200
    emerg = r_emerg.json()
    assert emerg["mode"] == "safety_escalation"
    assert emerg["is_emergency_escalation"] is True
    assert "112" in emerg["reply"] or "108" in emerg["reply"]

    # Diagnosis/prescription refusal
    r_rx = client.post(
        "/api/chat",
        json={"message": "Can you diagnose my fever and prescribe a tablet?", "language_code": "en", "language_name": "English"},
    )
    assert r_rx.status_code == 200
    rx = r_rx.json()
    assert rx["mode"] == "safety_escalation"
    assert rx["is_emergency_escalation"] is False


def test_appointments_and_admin_protection(client):
    # Public GET /api/appointments must be rejected
    r_unauth = client.get("/api/appointments")
    assert r_unauth.status_code == 401

    # Invalid consent must fail validation
    r_bad = client.post(
        "/api/appointments",
        json={
            "patient_name": "Test Patient",
            "mobile_number": "9876543210",
            "department_name": "Cardiology",
            "preferred_date": "2026-12-20",
            "preferred_time": "10:00 AM",
            "reason_for_visit": "Routine checkup",
            "consent_given": False,
        },
    )
    assert r_bad.status_code == 422

    # Valid appointment request
    r_create = client.post(
        "/api/appointments",
        json={
            "patient_name": "Asha Demo",
            "mobile_number": "9876543210",
            "email": "asha@example.com",
            "department_name": "Cardiology",
            "doctor_name": "Dr. Aarav Kulkarni (Demo)",
            "preferred_date": "2026-12-20",
            "preferred_time": "10:00 AM",
            "reason_for_visit": "Routine heart checkup",
            "consent_given": True,
        },
    )
    assert r_create.status_code == 201
    created = r_create.json()
    assert created["request_id"].startswith("REQ-")
    assert created["status"] == "Pending Review"

    # Admin login
    settings = get_settings()
    r_login = client.post(
        "/api/admin/login",
        json={"username": settings.admin_username, "password": settings.admin_password},
    )
    assert r_login.status_code == 200
    token = r_login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # List appointments as admin
    r_list = client.get("/api/appointments", headers=headers)
    assert r_list.status_code == 200
    assert any(item["request_id"] == created["request_id"] for item in r_list.json())

    # Update appointment status
    r_patch = client.patch(
        f"/api/appointments/{created['request_id']}",
        json={"status": "Confirmed by Staff", "staff_notes": "Confirmed via phone call"},
        headers=headers,
    )
    assert r_patch.status_code == 200
    assert r_patch.json()["status"] == "Confirmed by Staff"
