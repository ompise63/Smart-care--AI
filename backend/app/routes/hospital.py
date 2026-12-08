"""Public hospital directory endpoints (departments, doctors, FAQs)."""

from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.hospital import Department, Doctor, FAQ
from app.schemas.hospital import DepartmentOut, DoctorOut, FAQOut

router = APIRouter(prefix="/api", tags=["Hospital Directory"])


@router.get("/departments", response_model=List[DepartmentOut])
def list_departments(db: Session = Depends(get_db)):
    """Return all hospital departments (demo pilot records)."""
    return db.query(Department).order_by(Department.id).all()


@router.get("/doctors", response_model=List[DoctorOut])
def list_doctors(
    department: Optional[str] = Query(default=None, description="Filter by department name"),
    db: Session = Depends(get_db),
):
    """Return sample doctors, optionally filtered by department name."""
    query = db.query(Doctor).join(Department)
    if department:
        query = query.filter(Department.name.ilike(f"%{department.strip()}%"))

    doctors = query.order_by(Doctor.id).all()
    return [
        DoctorOut(
            id=doc.id,
            name=doc.name,
            qualification=doc.qualification,
            specialty=doc.specialty,
            department_id=doc.department_id,
            department_name=doc.department.name if doc.department else "General",
            experience_years=doc.experience_years,
            languages_spoken=doc.languages_spoken,
            consultation_days=doc.consultation_days,
            consultation_hours=doc.consultation_hours,
            is_demo=doc.is_demo,
        )
        for doc in doctors
    ]


@router.get("/faqs", response_model=List[FAQOut])
def list_faqs(db: Session = Depends(get_db)):
    """Return hospital FAQs."""
    return db.query(FAQ).order_by(FAQ.id).all()
