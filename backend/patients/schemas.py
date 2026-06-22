"""
patients/schemas.py
-------------------
Pydantic request/response schemas.
"""
from __future__ import annotations

import json
from datetime import datetime
from typing import Any, List, Optional

from pydantic import BaseModel, field_validator, model_validator


# ---------------------------------------------------------------------------
# Shared helpers
# ---------------------------------------------------------------------------
def _parse_json_list(v: Any) -> List[str]:
    if isinstance(v, list):
        return v
    if isinstance(v, str):
        try:
            result = json.loads(v)
            return result if isinstance(result, list) else []
        except (ValueError, TypeError):
            return []
    return []


# ---------------------------------------------------------------------------
# Vital Reading schemas
# ---------------------------------------------------------------------------
class VitalReadingCreate(BaseModel):
    spo2: float
    heart_rate: int
    bp_systolic: int
    bp_diastolic: int
    temperature: float
    respiratory_rate: int
    consciousness_level: str = "A"
    notes: Optional[str] = None
    manually_entered: bool = True

    @field_validator("consciousness_level")
    @classmethod
    def validate_avpu(cls, v: str) -> str:
        allowed = {"A", "V", "P", "U"}
        if v.upper() not in allowed:
            raise ValueError(f"consciousness_level must be one of {allowed}")
        return v.upper()


class VitalReadingOut(BaseModel):
    id: int
    patient_id: int
    recorded_by: Optional[int]
    timestamp: datetime
    spo2: float
    heart_rate: int
    bp_systolic: int
    bp_diastolic: int
    temperature: float
    respiratory_rate: int
    consciousness_level: str
    news2_score: int
    urgency_flag: bool
    manually_entered: bool
    notes: Optional[str]

    model_config = {"from_attributes": True}


# ---------------------------------------------------------------------------
# Patient schemas
# ---------------------------------------------------------------------------
VALID_CONDITIONS = {"stable", "warning", "critical", "discharged"}
VALID_GENDERS = {"male", "female", "other"}
VALID_BLOOD_TYPES = {"A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "unknown"}


class PatientCreate(BaseModel):
    name: str
    age: int
    gender: str
    ward: str
    bed_number: str
    admission_date: Optional[datetime] = None
    diagnosis: str
    doctor_name: str
    condition_status: str = "stable"
    blood_type: str = "unknown"
    allergies: List[str] = []
    medications: List[str] = []
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None

    @field_validator("condition_status")
    @classmethod
    def validate_status(cls, v: str) -> str:
        if v not in VALID_CONDITIONS:
            raise ValueError(f"condition_status must be one of {VALID_CONDITIONS}")
        return v

    @field_validator("gender")
    @classmethod
    def validate_gender(cls, v: str) -> str:
        if v.lower() not in VALID_GENDERS:
            raise ValueError(f"gender must be one of {VALID_GENDERS}")
        return v.lower()

    @field_validator("blood_type")
    @classmethod
    def validate_blood_type(cls, v: str) -> str:
        if v not in VALID_BLOOD_TYPES:
            raise ValueError(f"blood_type must be one of {VALID_BLOOD_TYPES}")
        return v

    @field_validator("allergies", "medications", mode="before")
    @classmethod
    def parse_list(cls, v: Any) -> List[str]:
        return _parse_json_list(v)


class PatientUpdate(BaseModel):
    name: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    ward: Optional[str] = None
    bed_number: Optional[str] = None
    diagnosis: Optional[str] = None
    doctor_name: Optional[str] = None
    condition_status: Optional[str] = None
    blood_type: Optional[str] = None
    allergies: Optional[List[str]] = None
    medications: Optional[List[str]] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None

    @field_validator("allergies", "medications", mode="before")
    @classmethod
    def parse_list(cls, v: Any) -> Optional[List[str]]:
        if v is None:
            return None
        return _parse_json_list(v)


class AssignNurseRequest(BaseModel):
    nurse_id: int


class PatientOut(BaseModel):
    id: int
    patient_code: str
    name: str
    age: int
    gender: str
    ward: str
    bed_number: str
    admission_date: datetime
    diagnosis: str
    doctor_name: str
    assigned_nurse_id: Optional[int]
    condition_status: str
    blood_type: str
    allergies: List[str]
    medications: List[str]
    emergency_contact_name: Optional[str]
    emergency_contact_phone: Optional[str]
    created_at: datetime
    updated_at: datetime
    is_active: bool

    model_config = {"from_attributes": True}


class PatientDetailOut(PatientOut):
    vitals: List[VitalReadingOut] = []


# ---------------------------------------------------------------------------
# Stats schema
# ---------------------------------------------------------------------------
class StatsSummary(BaseModel):
    total_active: int
    stable: int
    warning: int
    critical: int
    discharged: int
    total_patients: int


# ---------------------------------------------------------------------------
# Bed availability
# ---------------------------------------------------------------------------
class BedInfo(BaseModel):
    bed_number: str
    is_occupied: bool
    patient_name: Optional[str] = None
