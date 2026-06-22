"""
patients/crud.py
----------------
Database CRUD operations for Patient and VitalReading.
"""
from __future__ import annotations

import random
import string
from datetime import datetime, timezone
from typing import List, Optional

from sqlalchemy import func
from sqlalchemy.orm import Session

from patients.models import Patient, User, VitalReading
from patients.news2 import calculate_news2
from patients.schemas import (
    AssignNurseRequest,
    PatientCreate,
    PatientUpdate,
    StatsSummary,
    VitalReadingCreate,
)


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def _unique_patient_code(db: Session) -> str:
    while True:
        code = "PAT-" + "".join(random.choices(string.digits, k=4))
        exists = db.query(Patient).filter(Patient.patient_code == code).first()
        if not exists:
            return code


def _apply_news2(vital: VitalReading) -> None:
    result = calculate_news2(
        respiratory_rate=vital.respiratory_rate,
        spo2=vital.spo2,
        bp_systolic=vital.bp_systolic,
        heart_rate=vital.heart_rate,
        consciousness_level=vital.consciousness_level,
        temperature=vital.temperature,
    )
    vital.news2_score = result.total_score
    vital.urgency_flag = result.urgency_flag


# ---------------------------------------------------------------------------
# Patient CRUD
# ---------------------------------------------------------------------------
def create_patient(db: Session, data: PatientCreate) -> Patient:
    patient = Patient(
        patient_code=_unique_patient_code(db),
        name=data.name,
        age=data.age,
        gender=data.gender,
        ward=data.ward,
        bed_number=data.bed_number,
        admission_date=data.admission_date or datetime.now(timezone.utc),
        diagnosis=data.diagnosis,
        doctor_name=data.doctor_name,
        condition_status=data.condition_status,
        blood_type=data.blood_type,
        allergies=data.allergies,
        medications=data.medications,
        emergency_contact_name=data.emergency_contact_name,
        emergency_contact_phone=data.emergency_contact_phone,
    )
    db.add(patient)
    db.commit()
    db.refresh(patient)
    return patient


def get_patients(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    nurse_id: Optional[int] = None,
) -> List[Patient]:
    q = db.query(Patient).filter(Patient.is_active == True)
    if nurse_id is not None:
        q = q.filter(Patient.assigned_nurse_id == nurse_id)
    return q.offset(skip).limit(limit).all()


def get_patient(db: Session, patient_id: int) -> Optional[Patient]:
    return db.query(Patient).filter(Patient.id == patient_id).first()


def update_patient(
    db: Session, patient_id: int, data: PatientUpdate
) -> Optional[Patient]:
    patient = get_patient(db, patient_id)
    if not patient:
        return None
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(patient, field, value)
    patient.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(patient)
    return patient


def soft_delete_patient(db: Session, patient_id: int) -> Optional[Patient]:
    patient = get_patient(db, patient_id)
    if not patient:
        return None
    patient.is_active = False
    patient.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(patient)
    return patient


def assign_nurse(
    db: Session, patient_id: int, data: AssignNurseRequest
) -> Optional[Patient]:
    patient = get_patient(db, patient_id)
    if not patient:
        return None
    patient.assigned_nurse_id = data.nurse_id
    patient.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(patient)
    return patient


def get_patients_by_ward(db: Session, ward_name: str) -> List[Patient]:
    return (
        db.query(Patient)
        .filter(Patient.ward.ilike(f"%{ward_name}%"), Patient.is_active == True)
        .all()
    )


def get_stats_summary(db: Session) -> StatsSummary:
    active_patients = db.query(Patient).filter(Patient.is_active == True)
    total_active = active_patients.count()

    counts = {
        row.condition_status: row.cnt
        for row in db.query(
            Patient.condition_status,
            func.count(Patient.id).label("cnt"),
        )
        .filter(Patient.is_active == True)
        .group_by(Patient.condition_status)
        .all()
    }

    return StatsSummary(
        total_active=total_active,
        stable=counts.get("stable", 0),
        warning=counts.get("warning", 0),
        critical=counts.get("critical", 0),
        discharged=counts.get("discharged", 0),
        total_patients=db.query(Patient).count(),
    )


# ---------------------------------------------------------------------------
# Vital Reading CRUD
# ---------------------------------------------------------------------------
def get_vitals(db: Session, patient_id: int, limit: int = 50) -> List[VitalReading]:
    return (
        db.query(VitalReading)
        .filter(VitalReading.patient_id == patient_id)
        .order_by(VitalReading.timestamp.desc())
        .limit(limit)
        .all()
    )


def add_vital(
    db: Session,
    patient_id: int,
    data: VitalReadingCreate,
    recorded_by: Optional[int] = None,
) -> VitalReading:
    vital = VitalReading(
        patient_id=patient_id,
        recorded_by=recorded_by,
        spo2=data.spo2,
        heart_rate=data.heart_rate,
        bp_systolic=data.bp_systolic,
        bp_diastolic=data.bp_diastolic,
        temperature=data.temperature,
        respiratory_rate=data.respiratory_rate,
        consciousness_level=data.consciousness_level,
        manually_entered=data.manually_entered,
        notes=data.notes,
    )
    _apply_news2(vital)
    db.add(vital)
    db.commit()
    db.refresh(vital)
    return vital


# ---------------------------------------------------------------------------
# Ensure seed users exist
# ---------------------------------------------------------------------------
def ensure_seed_users(db: Session) -> None:
    users = [
        User(id=1, username="admin", full_name="Dr. Admin", role="admin"),
        User(id=2, username="nurse1", full_name="Nurse Alice", role="nurse"),
        User(id=3, username="nurse2", full_name="Nurse Bob", role="nurse"),
        User(id=4, username="doctor1", full_name="Dr. Sarah Kim", role="doctor"),
    ]
    for u in users:
        existing = db.query(User).filter(User.id == u.id).first()
        if not existing:
            db.add(u)
    db.commit()
