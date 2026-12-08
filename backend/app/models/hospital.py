"""SQLAlchemy ORM models for SmartCare Hospital Assistant."""

from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.database.session import Base


def utc_now() -> datetime:
    """Return current UTC timestamp."""
    return datetime.now(timezone.utc)


class Department(Base):
    """Hospital department metadata (demo/sample data until hospital onboarding)."""

    __tablename__ = "departments"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False, index=True)
    slug = Column(String(100), unique=True, nullable=False)
    description = Column(Text, nullable=False)
    floor_location = Column(String(120), nullable=False)
    opd_hours = Column(String(120), nullable=False)
    phone_extension = Column(String(40), nullable=False)
    services_summary = Column(Text, nullable=False)
    is_emergency = Column(Boolean, default=False, nullable=False)
    is_demo = Column(Boolean, default=True, nullable=False)

    doctors = relationship("Doctor", back_populates="department", cascade="all, delete-orphan")


class Doctor(Base):
    """Hospital doctor profile (fictional sample data for pilot)."""

    __tablename__ = "doctors"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    qualification = Column(String(160), nullable=False)
    specialty = Column(String(120), nullable=False)
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=False)
    experience_years = Column(Integer, nullable=False)
    languages_spoken = Column(String(200), nullable=False)
    consultation_days = Column(String(160), nullable=False)
    consultation_hours = Column(String(120), nullable=False)
    is_demo = Column(Boolean, default=True, nullable=False)

    department = relationship("Department", back_populates="doctors")


class AppointmentRequest(Base):
    """Patient appointment request (not a confirmed booking until staff approval)."""

    __tablename__ = "appointment_requests"

    id = Column(Integer, primary_key=True, index=True)
    request_id = Column(String(32), unique=True, nullable=False, index=True)
    patient_name = Column(String(120), nullable=False)
    mobile_number = Column(String(20), nullable=False)
    email = Column(String(160), nullable=True)
    department_name = Column(String(100), nullable=False, index=True)
    doctor_name = Column(String(120), nullable=True)
    preferred_date = Column(String(20), nullable=False)
    preferred_time = Column(String(30), nullable=False)
    reason_for_visit = Column(Text, nullable=False)
    consent_given = Column(Boolean, default=False, nullable=False)
    status = Column(String(32), default="Pending Review", nullable=False, index=True)
    staff_notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)


class FAQ(Base):
    """Frequently asked questions for patients and visitors."""

    __tablename__ = "faqs"

    id = Column(Integer, primary_key=True, index=True)
    category = Column(String(80), nullable=False, index=True)
    question = Column(Text, nullable=False)
    answer = Column(Text, nullable=False)
    is_demo = Column(Boolean, default=True, nullable=False)
