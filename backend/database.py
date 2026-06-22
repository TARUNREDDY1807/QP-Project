"""
database.py
-----------
MQX Platform – SQLAlchemy engine setup + all 17 ORM models.
"""
from datetime import datetime
from sqlalchemy import (
    create_engine, Column, Integer, String, Float, DateTime,
    ForeignKey, Text, Enum, Boolean, JSON
)
from sqlalchemy.orm import sessionmaker, relationship, declarative_base
import config

Base = declarative_base()

# SQLite doesn't support pool_recycle; guard accordingly
_is_sqlite = config.DATABASE_URL.startswith("sqlite")
engine = create_engine(
    config.DATABASE_URL,
    pool_pre_ping=not _is_sqlite,
    **({} if _is_sqlite else {"pool_recycle": 3600}),
    connect_args={"check_same_thread": False} if _is_sqlite else {},
    echo=False,
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ── 1. Users ───────────────────────────────────────────────────────────────
class User(Base):
    __tablename__ = "users"
    id            = Column(Integer, primary_key=True, autoincrement=True)
    username      = Column(String(100), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role          = Column(Enum("Admin", "Doctor", "Nurse", "Receptionist",
                                name="user_roles"), nullable=False)
    name          = Column(String(150), nullable=False)
    email         = Column(String(150), unique=True, nullable=False)
    created_at    = Column(DateTime, default=datetime.utcnow)

    chat_history  = relationship("AIChatHistory", back_populates="user")
    query_logs    = relationship("QueryLog",      back_populates="user")
    notifications = relationship("Notification",  back_populates="user")


# ── 2. Doctors ─────────────────────────────────────────────────────────────
class Doctor(Base):
    __tablename__ = "doctors"
    id             = Column(Integer, primary_key=True, autoincrement=True)
    name           = Column(String(150), nullable=False)
    specialization = Column(String(150), nullable=False)
    phone          = Column(String(25),  nullable=False)
    email          = Column(String(150), unique=True, nullable=False)
    status         = Column(String(20),  default="Active")

    patients         = relationship("Patient",       back_populates="doctor")
    appointments     = relationship("Appointment",   back_populates="doctor")
    prescriptions    = relationship("Prescription",  back_populates="doctor")
    medical_records  = relationship("MedicalRecord", back_populates="doctor")
    staff_assignments = relationship("StaffAssignment", back_populates="doctor")


# ── 3. Nurses ──────────────────────────────────────────────────────────────
class Nurse(Base):
    __tablename__ = "nurses"
    id         = Column(Integer, primary_key=True, autoincrement=True)
    name       = Column(String(150), nullable=False)
    phone      = Column(String(25),  nullable=False)
    email      = Column(String(150), unique=True, nullable=False)
    department = Column(String(150), nullable=False)
    status     = Column(String(20),  default="Active")

    vitals            = relationship("Vital",          back_populates="nurse")
    emergency_alerts  = relationship("EmergencyAlert", back_populates="nurse")
    staff_assignments = relationship("StaffAssignment", back_populates="nurse")


# ── 4. Wards ───────────────────────────────────────────────────────────────
class Ward(Base):
    __tablename__ = "wards"
    id                = Column(Integer, primary_key=True, autoincrement=True)
    name              = Column(String(100), nullable=False)
    ward_type         = Column(String(50),  nullable=False)  # ICU, General, Emergency…
    capacity          = Column(Integer,     nullable=False, default=20)
    current_occupancy = Column(Integer,     nullable=False, default=0)

    patients          = relationship("Patient",         back_populates="ward")
    admissions        = relationship("Admission",       back_populates="ward")
    emergency_alerts  = relationship("EmergencyAlert",  back_populates="ward")
    staff_assignments = relationship("StaffAssignment", back_populates="ward")


# ── 5. Guardians ───────────────────────────────────────────────────────────
class Guardian(Base):
    __tablename__ = "guardians"
    id       = Column(Integer, primary_key=True, autoincrement=True)
    name     = Column(String(150), nullable=False)
    phone    = Column(String(25),  nullable=False)
    email    = Column(String(150))
    relation = Column(String(80),  nullable=False)
    address  = Column(Text)

    patients = relationship("Patient", back_populates="guardian")


# ── 6. Patients ────────────────────────────────────────────────────────────
class Patient(Base):
    __tablename__ = "patients"
    id                  = Column(Integer, primary_key=True, autoincrement=True)
    name                = Column(String(150), nullable=False)
    age                 = Column(Integer,     nullable=False)
    gender              = Column(String(20),  nullable=False)
    blood_group         = Column(String(10))
    pathological_diagnosis = Column(String(255))
    doctor_id           = Column(Integer, ForeignKey("doctors.id"))
    ward_id             = Column(Integer, ForeignKey("wards.id"))
    bed_number          = Column(String(20))
    admission_date      = Column(DateTime, default=datetime.utcnow)
    status              = Column(String(30), default="Active")   # Active, Discharged, Critical
    guardian_id         = Column(Integer, ForeignKey("guardians.id"))

    doctor              = relationship("Doctor",           back_populates="patients")
    ward                = relationship("Ward",             back_populates="patients")
    guardian            = relationship("Guardian",         back_populates="patients")
    vitals              = relationship("Vital",            back_populates="patient", cascade="all,delete")
    prescriptions       = relationship("Prescription",     back_populates="patient", cascade="all,delete")
    medical_records     = relationship("MedicalRecord",    back_populates="patient", cascade="all,delete")
    appointments        = relationship("Appointment",      back_populates="patient", cascade="all,delete")
    admissions          = relationship("Admission",        back_populates="patient", cascade="all,delete")
    emergency_alerts    = relationship("EmergencyAlert",   back_populates="patient", cascade="all,delete")
    risk_predictions    = relationship("RiskPrediction",   back_populates="patient", cascade="all,delete")


# ── 7. StaffAssignments ────────────────────────────────────────────────────
class StaffAssignment(Base):
    __tablename__ = "staff_assignments"
    id          = Column(Integer,  primary_key=True, autoincrement=True)
    doctor_id   = Column(Integer,  ForeignKey("doctors.id"))
    nurse_id    = Column(Integer,  ForeignKey("nurses.id"))
    ward_id     = Column(Integer,  ForeignKey("wards.id"))
    shift_start = Column(DateTime, nullable=False)
    shift_end   = Column(DateTime, nullable=False)

    doctor      = relationship("Doctor", back_populates="staff_assignments")
    nurse       = relationship("Nurse",  back_populates="staff_assignments")
    ward        = relationship("Ward",   back_populates="staff_assignments")


# ── 8. Appointments ────────────────────────────────────────────────────────
class Appointment(Base):
    __tablename__ = "appointments"
    id               = Column(Integer,  primary_key=True, autoincrement=True)
    patient_id       = Column(Integer,  ForeignKey("patients.id"))
    doctor_id        = Column(Integer,  ForeignKey("doctors.id"))
    appointment_date = Column(DateTime, nullable=False)
    status           = Column(String(30), default="Scheduled")
    notes            = Column(Text)

    patient          = relationship("Patient", back_populates="appointments")
    doctor           = relationship("Doctor",  back_populates="appointments")


# ── 9. Admissions ──────────────────────────────────────────────────────────
class Admission(Base):
    __tablename__ = "admissions"
    id             = Column(Integer,  primary_key=True, autoincrement=True)
    patient_id     = Column(Integer,  ForeignKey("patients.id"))
    ward_id        = Column(Integer,  ForeignKey("wards.id"))
    bed_number     = Column(String(20))
    admission_date = Column(DateTime, default=datetime.utcnow)
    discharge_date = Column(DateTime, nullable=True)
    status         = Column(String(30), default="Admitted")

    patient        = relationship("Patient", back_populates="admissions")
    ward           = relationship("Ward",    back_populates="admissions")


# ── 10. MedicalRecords ─────────────────────────────────────────────────────
class MedicalRecord(Base):
    __tablename__ = "medical_records"
    id         = Column(Integer,  primary_key=True, autoincrement=True)
    patient_id = Column(Integer,  ForeignKey("patients.id"))
    doctor_id  = Column(Integer,  ForeignKey("doctors.id"))
    visit_date = Column(DateTime, default=datetime.utcnow)
    diagnosis  = Column(String(255))
    treatment  = Column(Text)
    notes      = Column(Text)

    patient    = relationship("Patient", back_populates="medical_records")
    doctor     = relationship("Doctor",  back_populates="medical_records")


# ── 11. Vitals ─────────────────────────────────────────────────────────────
class Vital(Base):
    __tablename__ = "vitals"
    id                  = Column(Integer, primary_key=True, autoincrement=True)
    patient_id          = Column(Integer, ForeignKey("patients.id"))
    nurse_id            = Column(Integer, ForeignKey("nurses.id"), nullable=True)
    recorded_at         = Column(DateTime, default=datetime.utcnow)
    heart_rate          = Column(Float)
    bp_systolic         = Column(Float)
    bp_diastolic        = Column(Float)
    blood_sugar         = Column(Float)
    temperature         = Column(Float)
    spo2                = Column(Float)
    respiratory_rate    = Column(Float)
    consciousness_level = Column(String(5), default="A")
    news2_score         = Column(Integer, default=0)
    status              = Column(String(30), default="Normal")  # Normal, Warning, Critical

    patient             = relationship("Patient", back_populates="vitals")
    nurse               = relationship("Nurse",   back_populates="vitals")


# ── 12. Prescriptions ──────────────────────────────────────────────────────
class Prescription(Base):
    __tablename__ = "prescriptions"
    id              = Column(Integer,  primary_key=True, autoincrement=True)
    patient_id      = Column(Integer,  ForeignKey("patients.id"))
    doctor_id       = Column(Integer,  ForeignKey("doctors.id"))
    prescribed_date = Column(DateTime, default=datetime.utcnow)
    medication_name = Column(String(200), nullable=False)
    dosage          = Column(String(100))
    frequency       = Column(String(100))
    duration        = Column(String(100))
    status          = Column(String(30), default="Active")

    patient         = relationship("Patient", back_populates="prescriptions")
    doctor          = relationship("Doctor",  back_populates="prescriptions")


# ── 13. Notifications ──────────────────────────────────────────────────────
class Notification(Base):
    __tablename__ = "notifications"
    id         = Column(Integer,  primary_key=True, autoincrement=True)
    user_id    = Column(Integer,  ForeignKey("users.id"))
    message    = Column(Text,     nullable=False)
    notif_type = Column(String(50), default="Info")
    is_read    = Column(Boolean,  default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    user       = relationship("User", back_populates="notifications")


# ── 14. EmergencyAlerts ────────────────────────────────────────────────────
class EmergencyAlert(Base):
    __tablename__ = "emergency_alerts"
    id         = Column(Integer,  primary_key=True, autoincrement=True)
    patient_id = Column(Integer,  ForeignKey("patients.id"))
    ward_id    = Column(Integer,  ForeignKey("wards.id"),  nullable=True)
    nurse_id   = Column(Integer,  ForeignKey("nurses.id"), nullable=True)
    alert_type = Column(String(80),  nullable=False)
    message    = Column(Text,        nullable=False)
    status     = Column(String(30),  default="Unresolved")
    created_at = Column(DateTime, default=datetime.utcnow)

    patient    = relationship("Patient", back_populates="emergency_alerts")
    ward       = relationship("Ward",    back_populates="emergency_alerts")
    nurse      = relationship("Nurse",   back_populates="emergency_alerts")


# ── 15. AIChatHistory ──────────────────────────────────────────────────────
class AIChatHistory(Base):
    __tablename__ = "ai_chat_history"
    id         = Column(Integer,  primary_key=True, autoincrement=True)
    user_id    = Column(Integer,  ForeignKey("users.id"), nullable=True)
    session_id = Column(String(100))
    message    = Column(Text, nullable=False)
    sender     = Column(String(20), default="user")   # user / assistant
    created_at = Column(DateTime, default=datetime.utcnow)

    user       = relationship("User", back_populates="chat_history")


# ── 16. QueryLogs ──────────────────────────────────────────────────────────
class QueryLog(Base):
    __tablename__ = "query_logs"
    id               = Column(Integer,  primary_key=True, autoincrement=True)
    user_id          = Column(Integer,  ForeignKey("users.id"), nullable=True)
    query_text       = Column(Text,     nullable=False)
    query_type       = Column(String(80))
    execution_time_ms = Column(Float, default=0.0)
    created_at       = Column(DateTime, default=datetime.utcnow)

    user             = relationship("User", back_populates="query_logs")


# ── 17. RiskPredictions ────────────────────────────────────────────────────
class RiskPrediction(Base):
    __tablename__ = "risk_predictions"
    id           = Column(Integer,  primary_key=True, autoincrement=True)
    patient_id   = Column(Integer,  ForeignKey("patients.id"))
    risk_score   = Column(Float,    default=0.0)
    risk_level   = Column(String(20), default="Low")
    complications = Column(Text)
    predicted_at = Column(DateTime, default=datetime.utcnow)

    patient      = relationship("Patient", back_populates="risk_predictions")