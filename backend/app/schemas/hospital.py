"""Pydantic request and response schemas for SmartCare API."""

from datetime import datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, Field, field_validator
import re


class DepartmentOut(BaseModel):
    id: int
    name: str
    slug: str
    description: str
    floor_location: str
    opd_hours: str
    phone_extension: str
    services_summary: str
    is_emergency: bool
    is_demo: bool

    model_config = {"from_attributes": True}


class DoctorOut(BaseModel):
    id: int
    name: str
    qualification: str
    specialty: str
    department_id: int
    department_name: str
    experience_years: int
    languages_spoken: str
    consultation_days: str
    consultation_hours: str
    is_demo: bool


class FAQOut(BaseModel):
    id: int
    category: str
    question: str
    answer: str
    is_demo: bool

    model_config = {"from_attributes": True}


class ChatHistoryMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=2000)


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=1500)
    language_code: str = Field(default="en", max_length=16)
    language_name: str = Field(default="English", max_length=60)
    history: List[ChatHistoryMessage] = Field(default_factory=list, max_length=12)


class ChatResponse(BaseModel):
    reply: str
    mode: Literal["ai", "demo", "safety_escalation"]
    language_code: str
    language_name: str
    disclaimer: str
    is_emergency_escalation: bool = False
    suggested_actions: List[str] = Field(default_factory=list)


class AppointmentRequestCreate(BaseModel):
    patient_name: str = Field(..., min_length=2, max_length=120)
    mobile_number: str = Field(..., min_length=7, max_length=20)
    email: Optional[str] = Field(default=None, max_length=160)
    department_name: str = Field(..., min_length=2, max_length=100)
    doctor_name: Optional[str] = Field(default=None, max_length=120)
    preferred_date: str = Field(..., min_length=8, max_length=20)
    preferred_time: str = Field(..., min_length=2, max_length=30)
    reason_for_visit: str = Field(..., min_length=3, max_length=1000)
    consent_given: bool

    @field_validator("mobile_number")
    @classmethod
    def validate_mobile(cls, value: str) -> str:
        cleaned = re.sub(r"[\s\-()]", "", value)
        if not re.match(r"^\+?\d{7,15}$", cleaned):
            raise ValueError("Please enter a valid mobile number (7 to 15 digits).")
        return value.strip()

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: Optional[str]) -> Optional[str]:
        if value is None or value.strip() == "":
            return None
        cleaned = value.strip()
        if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", cleaned):
            raise ValueError("Please enter a valid email address.")
        return cleaned

    @field_validator("consent_given")
    @classmethod
    def validate_consent(cls, value: bool) -> bool:
        if not value:
            raise ValueError("Patient consent is required before submitting an appointment request.")
        return value


class AppointmentRequestCreated(BaseModel):
    request_id: str
    status: str
    message: str
    department_name: str
    doctor_name: Optional[str]
    preferred_date: str
    preferred_time: str
    disclaimer: str


class AppointmentRequestOut(BaseModel):
    id: int
    request_id: str
    patient_name: str
    mobile_number: str
    email: Optional[str]
    department_name: str
    doctor_name: Optional[str]
    preferred_date: str
    preferred_time: str
    reason_for_visit: str
    consent_given: bool
    status: str
    staff_notes: Optional[str]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class AppointmentStatusUpdate(BaseModel):
    status: Literal["Pending Review", "Contacted", "Confirmed by Staff", "Rescheduled", "Cancelled"]
    staff_notes: Optional[str] = Field(default=None, max_length=500)


class AdminLoginRequest(BaseModel):
    username: str = Field(..., min_length=1, max_length=80)
    password: str = Field(..., min_length=1, max_length=200)


class AdminTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    username: str
    expires_in_minutes: int
