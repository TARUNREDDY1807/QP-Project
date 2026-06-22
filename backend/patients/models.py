"""
patients/models.py
------------------
SQLAlchemy ORM models for Patient and VitalReading.
"""
import json
import random
import string
from datetime import datetime, timezone

from sqlalchemy import (
    Boolean, Column, DateTime, Enum, Float, ForeignKey,
    Integer, String, Text, UniqueConstraint,
)
from sqlalchemy.orm import relationship

from database import Base


# ---------------------------------------------------------------------------
# Helper to store JSON arrays in SQLite TEXT columns
# ---------------------------------------------------------------------------
class JsonList(Text):
    """Thin wrapper: persists Python lists as JSON strings."""

    def process_bind_param(self, value, dialect):
        if value is None:
            return "[]"
        return json.dumps(value)

    def process_result_value(self, value, dialect):
        if value is None:
            return []
        try:
            return json.loads(value)
        except (ValueError, TypeError):
            return []


# ---------------------------------------------------------------------------
# Patient
# ---------------------------------------------------------------------------
CONDITION_STATUS = ("stable", "warning", "critical", "discharged")
GENDER_ENUM = ("male", "female", "other")
BLOOD_TYPE_ENUM = ("A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "unknown")


def _generate_patient_code() -> str:
    digits = "".join(random.choices(string.digits, k=4))
    return f"PAT-{digits}"


class Patient(Base):
    __tablename__ = "patients"

    id = Column(Integer, primary_key=True, index=True)
    patient_code = Column(String(10), unique=True, nullable=False, index=True)
    name = Column(String(120), nullable=False)
    age = Column(Integer, nullable=False)
    gender = Column(Enum(*GENDER_ENUM, name="gender_enum"), nullable=False)

    ward = Column(String(60), nullable=False, index=True)
    bed_number = Column(String(10), nullable=False)

    admission_date = Column(DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))
    diagnosis = Column(String(255), nullable=False)
    doctor_name = Column(String(120), nullable=False)

    assigned_nurse_id = Column(Integer, ForeignKey("users.id"), nullable=True)

    condition_status = Column(
        Enum(*CONDITION_STATUS, name="condition_enum"),
        nullable=False,
        default="stable",
    )

    blood_type = Column(Enum(*BLOOD_TYPE_ENUM, name="blood_type_enum"), default="unknown")
    allergies = Column(JsonList, default=[])
    medications = Column(JsonList, default=[])

    emergency_contact_name = Column(String(120), nullable=True)
    emergency_contact_phone = Column(String(30), nullable=True)

    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )
    is_active = Column(Boolean, default=True, nullable=False)

    # Relationships
    vitals = relationship("VitalReading", back_populates="patient", cascade="all, delete-orphan")

    __table_args__ = (
        UniqueConstraint("ward", "bed_number", name="uq_ward_bed"),
    )

    def __repr__(self) -> str:
        return f"<Patient {self.patient_code} – {self.name}>"


# ---------------------------------------------------------------------------
# Fake users table (referenced by FK) – real table lives in Module 1 DB
# We create a minimal shadow table so FK constraints work with SQLite.
# ---------------------------------------------------------------------------
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True)
    username = Column(String(60), unique=True)
    full_name = Column(String(120))
    role = Column(String(20))
    is_active = Column(Boolean, default=True)


# ---------------------------------------------------------------------------
# VitalReading
# ---------------------------------------------------------------------------
AVPU = ("A", "V", "P", "U")   # Alert, Voice, Pain, Unresponsive


class VitalReading(Base):
    __tablename__ = "vital_readings"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False, index=True)
    recorded_by = Column(Integer, ForeignKey("users.id"), nullable=True)

    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)

    spo2 = Column(Float, nullable=False)                # %
    heart_rate = Column(Integer, nullable=False)         # bpm
    bp_systolic = Column(Integer, nullable=False)        # mmHg
    bp_diastolic = Column(Integer, nullable=False)       # mmHg
    temperature = Column(Float, nullable=False)          # °C
    respiratory_rate = Column(Integer, nullable=False)  # breaths/min
    consciousness_level = Column(
        Enum(*AVPU, name="avpu_enum"), nullable=False, default="A"
    )

    news2_score = Column(Integer, nullable=False, default=0)
    urgency_flag = Column(Boolean, nullable=False, default=False)
    manually_entered = Column(Boolean, nullable=False, default=False)
    notes = Column(Text, nullable=True)

    patient = relationship("Patient", back_populates="vitals")
