"""
patients/router.py
------------------
All 10 REST endpoints for the Patient Management module.
"""
from __future__ import annotations

from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from auth.dependencies import CurrentUser, get_current_user, require_role
from database import get_db
from patients import crud
from patients.schemas import (
    AssignNurseRequest,
    BedInfo,
    PatientCreate,
    PatientDetailOut,
    PatientOut,
    PatientUpdate,
    StatsSummary,
    VitalReadingCreate,
    VitalReadingOut,
)
from patients.models import Patient

router = APIRouter(prefix="/patients", tags=["patients"])


# ---------------------------------------------------------------------------
# 1. POST /patients/ — admin only, register new patient
# ---------------------------------------------------------------------------
@router.post(
    "/",
    response_model=PatientOut,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new patient (admin only)",
)
def create_patient(
    payload: PatientCreate,
    db: Session = Depends(get_db),
    current_user: CurrentUser = Depends(require_role("admin")),
):
    return crud.create_patient(db, payload)


# ---------------------------------------------------------------------------
# 2. GET /patients/ — list active patients (admin: all, nurse: assigned only)
# ---------------------------------------------------------------------------
@router.get(
    "/",
    response_model=List[PatientOut],
    summary="List active patients",
)
def list_patients(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: CurrentUser = Depends(get_current_user),
):
    nurse_id = None if current_user.role == "admin" else current_user.id
    return crud.get_patients(db, skip=skip, limit=limit, nurse_id=nurse_id)


# ---------------------------------------------------------------------------
# 10. GET /patients/stats/summary — dashboard counts  (BEFORE /{id} routes)
# ---------------------------------------------------------------------------
@router.get(
    "/stats/summary",
    response_model=StatsSummary,
    summary="Get patient counts by condition status",
)
def stats_summary(
    db: Session = Depends(get_db),
    _: CurrentUser = Depends(get_current_user),
):
    return crud.get_stats_summary(db)


# ---------------------------------------------------------------------------
# 8. GET /patients/ward/{ward_name} — filter by ward
# ---------------------------------------------------------------------------
@router.get(
    "/ward/{ward_name}",
    response_model=List[PatientOut],
    summary="Filter patients by ward",
)
def patients_by_ward(
    ward_name: str,
    db: Session = Depends(get_db),
    _: CurrentUser = Depends(get_current_user),
):
    return crud.get_patients_by_ward(db, ward_name)


# ---------------------------------------------------------------------------
# 3. GET /patients/{id} — patient detail with vitals history
# ---------------------------------------------------------------------------
@router.get(
    "/{patient_id}",
    response_model=PatientDetailOut,
    summary="Get patient detail with vitals history",
)
def get_patient(
    patient_id: int,
    db: Session = Depends(get_db),
    current_user: CurrentUser = Depends(get_current_user),
):
    patient = crud.get_patient(db, patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    # Nurses can only view their assigned patients
    if current_user.role == "nurse" and patient.assigned_nurse_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    return patient


# ---------------------------------------------------------------------------
# 4. PATCH /patients/{id} — update patient info
# ---------------------------------------------------------------------------
@router.patch(
    "/{patient_id}",
    response_model=PatientOut,
    summary="Update patient information",
)
def update_patient(
    patient_id: int,
    payload: PatientUpdate,
    db: Session = Depends(get_db),
    current_user: CurrentUser = Depends(get_current_user),
):
    patient = crud.get_patient(db, patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    if current_user.role == "nurse" and patient.assigned_nurse_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    updated = crud.update_patient(db, patient_id, payload)
    return updated


# ---------------------------------------------------------------------------
# 5. DELETE /patients/{id} — soft delete (admin only)
# ---------------------------------------------------------------------------
@router.delete(
    "/{patient_id}",
    response_model=PatientOut,
    summary="Soft-delete a patient (admin only)",
)
def delete_patient(
    patient_id: int,
    db: Session = Depends(get_db),
    _: CurrentUser = Depends(require_role("admin")),
):
    patient = crud.soft_delete_patient(db, patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient


# ---------------------------------------------------------------------------
# 6. GET /patients/{id}/vitals — last 50 readings
# ---------------------------------------------------------------------------
@router.get(
    "/{patient_id}/vitals",
    response_model=List[VitalReadingOut],
    summary="Get last 50 vital readings for a patient",
)
def get_vitals(
    patient_id: int,
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    _: CurrentUser = Depends(get_current_user),
):
    patient = crud.get_patient(db, patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return crud.get_vitals(db, patient_id, limit=limit)


# ---------------------------------------------------------------------------
# 7. POST /patients/{id}/vitals — manually add vital reading
# ---------------------------------------------------------------------------
@router.post(
    "/{patient_id}/vitals",
    response_model=VitalReadingOut,
    status_code=status.HTTP_201_CREATED,
    summary="Manually add a vital reading (nurse action)",
)
def add_vital(
    patient_id: int,
    payload: VitalReadingCreate,
    db: Session = Depends(get_db),
    current_user: CurrentUser = Depends(require_role("nurse", "admin")),
):
    patient = crud.get_patient(db, patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return crud.add_vital(db, patient_id, payload, recorded_by=current_user.id)


# ---------------------------------------------------------------------------
# 9. PATCH /patients/{id}/assign — assign nurse to patient
# ---------------------------------------------------------------------------
@router.patch(
    "/{patient_id}/assign",
    response_model=PatientOut,
    summary="Assign a nurse to a patient (admin only)",
)
def assign_nurse(
    patient_id: int,
    payload: AssignNurseRequest,
    db: Session = Depends(get_db),
    _: CurrentUser = Depends(require_role("admin")),
):
    patient = crud.assign_nurse(db, patient_id, payload)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient


# ---------------------------------------------------------------------------
# Bed availability check (bonus – used by PatientForm live checker)
# ---------------------------------------------------------------------------
@router.get(
    "/beds/{ward_name}",
    response_model=List[BedInfo],
    summary="Check bed availability in a ward",
)
def check_beds(
    ward_name: str,
    db: Session = Depends(get_db),
    _: CurrentUser = Depends(get_current_user),
):
    # Define total beds per ward
    total_beds = {"ICU": 10, "General": 20, "Emergency": 8}
    bed_count = total_beds.get(ward_name, 15)

    occupied = {
        p.bed_number: p.name
        for p in db.query(Patient)
        .filter(Patient.ward == ward_name, Patient.is_active == True)
        .all()
    }

    return [
        BedInfo(
            bed_number=str(i + 1),
            is_occupied=str(i + 1) in occupied,
            patient_name=occupied.get(str(i + 1)),
        )
        for i in range(bed_count)
    ]
