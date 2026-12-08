"""Appointment request endpoints (public submission, admin-protected listing & updates)."""

import logging
import secrets
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.hospital import AppointmentRequest
from app.schemas.hospital import (
    AppointmentRequestCreate,
    AppointmentRequestCreated,
    AppointmentRequestOut,
    AppointmentStatusUpdate,
)
from app.services.auth_service import require_admin

logger = logging.getLogger("smartcare.appointments")

router = APIRouter(prefix="/api/appointments", tags=["Appointments"])


def _generate_request_id() -> str:
    return f"REQ-{secrets.token_hex(4).upper()}"


@router.post("", response_model=AppointmentRequestCreated, status_code=status.HTTP_201_CREATED)
def create_appointment_request(
    payload: AppointmentRequestCreate,
    db: Session = Depends(get_db),
):
    """Submit a new appointment request. Does not confirm a booking until staff review."""
    request_id = _generate_request_id()
    while db.query(AppointmentRequest).filter(AppointmentRequest.request_id == request_id).first():
        request_id = _generate_request_id()

    record = AppointmentRequest(
        request_id=request_id,
        patient_name=payload.patient_name.strip(),
        mobile_number=payload.mobile_number.strip(),
        email=payload.email,
        department_name=payload.department_name.strip(),
        doctor_name=payload.doctor_name.strip() if payload.doctor_name else None,
        preferred_date=payload.preferred_date.strip(),
        preferred_time=payload.preferred_time.strip(),
        reason_for_visit=payload.reason_for_visit.strip(),
        consent_given=payload.consent_given,
        status="Pending Review",
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    # Log only non-PII identifier
    logger.info("Created appointment request %s for department %s", record.request_id, record.department_name)

    return AppointmentRequestCreated(
        request_id=record.request_id,
        status=record.status,
        message=(
            "Your appointment request has been recorded. This is a request only—an authorised "
            "hospital staff member will contact you to confirm your final appointment slot."
        ),
        department_name=record.department_name,
        doctor_name=record.doctor_name,
        preferred_date=record.preferred_date,
        preferred_time=record.preferred_time,
        disclaimer="For urgent medical symptoms, please visit Emergency Medicine (24/7) or call 112 / 108.",
    )


@router.get("", response_model=List[AppointmentRequestOut])
def list_appointment_requests(
    search: Optional[str] = Query(default=None, description="Search by request ID, patient name, or department"),
    status_filter: Optional[str] = Query(default=None, alias="status", description="Filter by status"),
    _admin: str = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Protected admin endpoint: list all appointment requests."""
    query = db.query(AppointmentRequest)
    if status_filter:
        query = query.filter(AppointmentRequest.status == status_filter)
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            (AppointmentRequest.request_id.ilike(term))
            | (AppointmentRequest.patient_name.ilike(term))
            | (AppointmentRequest.department_name.ilike(term))
        )
    return query.order_by(AppointmentRequest.created_at.desc()).all()


@router.patch("/{request_id}", response_model=AppointmentRequestOut)
def update_appointment_status(
    request_id: str,
    payload: AppointmentStatusUpdate,
    _admin: str = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Protected admin endpoint: update appointment request status and staff notes."""
    record = db.query(AppointmentRequest).filter(AppointmentRequest.request_id == request_id).first()
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Appointment request {request_id} not found.",
        )

    record.status = payload.status
    if payload.staff_notes is not None:
        record.staff_notes = payload.staff_notes.strip()
    db.commit()
    db.refresh(record)

    logger.info("Updated appointment request %s to status %s", record.request_id, record.status)
    return record
