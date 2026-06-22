"""
seed.py
-------
MQX Platform – seeds mqx_hospital with a full clinical dataset:
  • 20 Doctors  • 25 Nurses  • 10 Wards  • 60 Guardians
  • 60 Patients (each with vitals, prescriptions, medical records, admissions)
  • 4 User accounts (Admin / Doctor / Nurse / Receptionist)

Run:  python seed.py
"""
import random
from datetime import datetime, timedelta
from werkzeug.security import generate_password_hash
from faker import Faker

from database import Base, SessionLocal, engine
from database import (
    User, Doctor, Nurse, Ward, Guardian, Patient,
    StaffAssignment, Appointment, Admission, MedicalRecord,
    Vital, Prescription, Notification, EmergencyAlert,
    AIChatHistory, QueryLog, RiskPrediction
)

fake = Faker()
random.seed(42)
Faker.seed(42)

# ── helpers ────────────────────────────────────────────────────────────────
SPECIALIZATIONS = [
    "Cardiology", "Neurology", "Orthopedics", "Pulmonology",
    "Endocrinology", "Nephrology", "Oncology", "General Surgery",
]
DEPARTMENTS = ["ICU", "Emergency", "General", "Pediatrics", "Oncology"]
WARD_TYPES  = ["ICU", "General", "Emergency", "Semi-Special", "Pediatrics"]
DISEASES    = [
    "Diabetes Mellitus", "Hypertension", "Asthma", "Heart Disease",
    "Pneumonia", "Kidney Disease", "Viral Fever", "COVID History",
    "Stroke Recovery", "COPD", "Appendicitis", "Fracture",
    "Sepsis", "Dengue", "Typhoid",
]
COMPLICATIONS = {
    "Diabetes Mellitus":  ["Diabetic Ketoacidosis", "Hypoglycemia Coma"],
    "Hypertension":       ["Hypertensive Crisis",   "Stroke Risk"],
    "Asthma":             ["Acute Bronchospasm",    "Status Asthmaticus"],
    "Heart Disease":      ["Myocardial Infarction", "Cardiac Arrest"],
    "Pneumonia":          ["Sepsis",                "Pleural Effusion"],
    "Kidney Disease":     ["Acute Kidney Injury",   "Uremic Syndrome"],
    "Viral Fever":        ["Dehydration",           "Febrile Seizure"],
    "COVID History":      ["Pulmonary Fibrosis",    "Thromboembolism"],
    "Stroke Recovery":    ["Recurrent Ischemic Event", "DVT"],
    "COPD":               ["Respiratory Failure",   "Cor Pulmonale"],
    "Appendicitis":       ["Peritonitis",           "Abscess"],
    "Fracture":           ["DVT",                   "Fat Embolism"],
    "Sepsis":             ["Multi-Organ Failure",   "Septic Shock"],
    "Dengue":             ["Dengue Hemorrhagic Fever", "Shock Syndrome"],
    "Typhoid":            ["Intestinal Perforation","Typhoid Encephalopathy"],
}
BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]
STATUSES     = ["Active", "Active", "Active", "Discharged", "Critical"]
MEDICATIONS  = [
    "Metformin 500mg", "Amlodipine 5mg", "Lisinopril 10mg",
    "Atorvastatin 20mg", "Salbutamol Inhaler", "Insulin Glargine 20U",
    "Furosemide 40mg", "Omeprazole 20mg", "Amoxicillin 500mg",
    "Ciprofloxacin 500mg", "Paracetamol 650mg", "Aspirin 75mg",
]
DOCTOR_NAMES = [
    "Dr. Arjun Sharma", "Dr. Priya Mehta", "Dr. Rahul Verma",
    "Dr. Anjali Nair",  "Dr. Suresh Iyer", "Dr. Kavita Reddy",
    "Dr. Ramesh Gupta", "Dr. Sunita Singh","Dr. Vikram Patel",
    "Dr. Deepa Krishnan","Dr. Arun Kumar",  "Dr. Neha Joshi",
    "Dr. Sanjay Tiwari","Dr. Pooja Agarwal","Dr. Harish Pandey",
    "Dr. Meena Dixit",  "Dr. Rajesh Malhotra","Dr. Shilpa Bose",
    "Dr. Naresh Chopra","Dr. Anita Saxena",
]
NURSE_NAMES = [
    "Mary Thomas", "Geetha Rajan", "Sudha Pillai", "Lakshmi Rao",
    "Anitha Menon","Preethi Nair", "Rekha Sharma", "Sunita Patel",
    "Kavitha Kumar","Deepa Joshi",  "Radha Gupta",  "Sneha Verma",
    "Pooja Pandey","Nisha Tiwari", "Meena Kapoor", "Sona Singh",
    "Rita Bose",   "Uma Agarwal",  "Latha Menon",  "Asha Pillai",
    "Jaya Reddy",  "Saranya Iyer", "Divya Nair",   "Swati Mishra",
    "Priya Balan",
]
WARD_NAMES = [
    "Cardiac ICU", "Neuro ICU", "General Ward A", "General Ward B",
    "Emergency Bay", "Semi-Special Ward", "Pediatric Ward",
    "Oncology Ward", "Orthopedic Ward", "Isolation Ward",
]


def _vital_by_disease(disease: str) -> dict:
    """Generate realistic vital signs correlated with disease."""
    d = disease.lower()
    hr  = random.randint(60,  100)
    sys = random.randint(110, 130)
    dia = random.randint(70,  85)
    sug = random.uniform(80,  120)
    tmp = round(random.uniform(36.2, 37.4), 1)
    sp2 = random.uniform(96,  100)
    rr  = random.randint(12,  18)

    if "hypertension" in d:
        sys = random.randint(140, 190);  dia = random.randint(90, 120)
    elif "diabetes" in d:
        sug = random.uniform(180, 380)
    elif "heart" in d or "cardiac" in d:
        hr  = random.randint(45,  55) if random.random() < .4 else random.randint(105, 140)
        sys = random.randint(85,  100)
    elif "asthma" in d or "copd" in d or "pneumonia" in d:
        sp2 = random.uniform(88,  93);  rr = random.randint(22, 30)
    elif "fever" in d or "dengue" in d or "typhoid" in d:
        tmp = round(random.uniform(38.5, 40.2), 1)
    elif "sepsis" in d:
        hr  = random.randint(110, 140); sys = random.randint(80, 95)
        tmp = round(random.uniform(38.8, 40.5), 1)

    news2 = 0
    if sp2 < 92:  news2 += 3
    elif sp2 < 94: news2 += 1
    if hr < 50 or hr > 130: news2 += 3
    elif hr > 110: news2 += 1
    if rr < 8 or rr > 25:   news2 += 3
    elif rr > 20:            news2 += 2
    if sys < 90:             news2 += 3
    if tmp > 39.1 or tmp < 35: news2 += 2
    status = "Critical" if news2 >= 7 else "Warning" if news2 >= 4 else "Normal"

    return dict(heart_rate=float(hr), bp_systolic=float(sys), bp_diastolic=float(dia),
                blood_sugar=round(sug, 1), temperature=tmp,
                spo2=round(sp2, 1), respiratory_rate=float(rr),
                consciousness_level="A", news2_score=news2, status=status)


def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if db.query(User).count() > 0:
            print("[!] Database already seeded. Skipping.")
            return

        # ── Users ──────────────────────────────────────────────────────────
        default_users = [
            User(username="admin",        password_hash=generate_password_hash("admin123"),        role="Admin",        name="System Administrator", email="admin@mqx.hospital"),
            User(username="doctor",       password_hash=generate_password_hash("doctor123"),       role="Doctor",       name="Dr. Admin Doctor",     email="doctor@mqx.hospital"),
            User(username="nurse",        password_hash=generate_password_hash("nurse123"),        role="Nurse",        name="Nurse Admin",          email="nurse@mqx.hospital"),
            User(username="receptionist", password_hash=generate_password_hash("reception123"),   role="Receptionist", name="Front Desk",           email="reception@mqx.hospital"),
        ]
        db.add_all(default_users);  db.flush()
        print("✓ Users seeded")

        # ── Doctors ────────────────────────────────────────────────────────
        doctors = []
        for i, dname in enumerate(DOCTOR_NAMES):
            d = Doctor(name=dname, specialization=SPECIALIZATIONS[i % len(SPECIALIZATIONS)],
                       phone=fake.numerify("98#######"), email=f"dr{i+1}@mqx.hospital")
            doctors.append(d)
        db.add_all(doctors);  db.flush()
        print(f"✓ {len(doctors)} Doctors seeded")

        # ── Nurses ─────────────────────────────────────────────────────────
        nurses = []
        for i, nname in enumerate(NURSE_NAMES):
            n = Nurse(name=nname, department=DEPARTMENTS[i % len(DEPARTMENTS)],
                      phone=fake.numerify("97#######"), email=f"nurse{i+1}@mqx.hospital")
            nurses.append(n)
        db.add_all(nurses);  db.flush()
        print(f"✓ {len(nurses)} Nurses seeded")

        # ── Wards ──────────────────────────────────────────────────────────
        wards = []
        for i, wname in enumerate(WARD_NAMES):
            cap = random.choice([8, 10, 12, 15, 20])
            occ = random.randint(max(0, cap - 5), cap)
            w = Ward(name=wname, ward_type=WARD_TYPES[i % len(WARD_TYPES)],
                     capacity=cap, current_occupancy=occ)
            wards.append(w)
        db.add_all(wards);  db.flush()
        print(f"✓ {len(wards)} Wards seeded")

        # ── Guardians ──────────────────────────────────────────────────────
        guardians = []
        rels = ["Father", "Mother", "Spouse", "Sibling", "Son", "Daughter"]
        for _ in range(60):
            g = Guardian(name=fake.name(), phone=fake.numerify("91#######"),
                         email=fake.email(), relation=random.choice(rels),
                         address=fake.address())
            guardians.append(g)
        db.add_all(guardians);  db.flush()
        print(f"✓ {len(guardians)} Guardians seeded")

        # ── Patients ───────────────────────────────────────────────────────
        patients = []
        now = datetime.utcnow()
        for i in range(60):
            disease = random.choice(DISEASES)
            doctor  = random.choice(doctors)
            ward    = random.choice(wards)
            status  = random.choice(STATUSES)
            pat = Patient(
                name=fake.name(), age=random.randint(18, 85),
                gender=random.choice(["Male", "Female"]),
                blood_group=random.choice(BLOOD_GROUPS),
                pathological_diagnosis=disease,
                doctor_id=doctor.id, ward_id=ward.id,
                bed_number=str(random.randint(1, 20)),
                admission_date=now - timedelta(days=random.randint(0, 30)),
                status=status,
                guardian_id=guardians[i].id,
            )
            patients.append(pat)
        db.add_all(patients);  db.flush()
        print(f"✓ {len(patients)} Patients seeded")

        # ── Vitals (8 readings per patient = 480 total) ────────────────────
        for pat in patients:
            for h in range(8):
                ts = now - timedelta(hours=h * 6)
                v  = _vital_by_disease(pat.pathological_diagnosis or "")
                db.add(Vital(patient_id=pat.id, nurse_id=random.choice(nurses).id,
                             recorded_at=ts, **v))

        # ── Prescriptions (2 per patient) ──────────────────────────────────
        for pat in patients:
            for _ in range(2):
                db.add(Prescription(
                    patient_id=pat.id, doctor_id=pat.doctor_id,
                    medication_name=random.choice(MEDICATIONS),
                    dosage=random.choice(["500mg", "250mg", "100mg", "20U"]),
                    frequency=random.choice(["Once daily", "Twice daily", "Three times daily"]),
                    duration=random.choice(["5 days", "10 days", "1 month"]),
                ))

        # ── MedicalRecords (1 per patient) ────────────────────────────────
        for pat in patients:
            db.add(MedicalRecord(
                patient_id=pat.id, doctor_id=pat.doctor_id,
                diagnosis=pat.pathological_diagnosis,
                treatment=f"Standard treatment protocol for {pat.pathological_diagnosis}",
                notes=fake.sentence(),
            ))

        # ── Admissions ────────────────────────────────────────────────────
        for pat in patients:
            discharge = (pat.admission_date + timedelta(days=random.randint(3, 14))
                         if pat.status == "Discharged" else None)
            db.add(Admission(patient_id=pat.id, ward_id=pat.ward_id,
                             bed_number=pat.bed_number, admission_date=pat.admission_date,
                             discharge_date=discharge,
                             status="Discharged" if discharge else "Admitted"))

        # ── Emergency Alerts (for critical patients) ───────────────────────
        crit = [p for p in patients if p.status == "Critical"]
        for pat in crit:
            db.add(EmergencyAlert(
                patient_id=pat.id, ward_id=pat.ward_id,
                nurse_id=random.choice(nurses).id,
                alert_type="Critical Vitals",
                message=f"Critical vitals detected for {pat.name}. Immediate attention required.",
                status="Unresolved",
            ))

        # ── Staff Assignments (20 assignments) ────────────────────────────
        for _ in range(20):
            s_start = now - timedelta(hours=random.randint(0, 12))
            db.add(StaffAssignment(
                doctor_id=random.choice(doctors).id,
                nurse_id=random.choice(nurses).id,
                ward_id=random.choice(wards).id,
                shift_start=s_start,
                shift_end=s_start + timedelta(hours=8),
            ))

        # ── RiskPredictions (pre-calculated) ──────────────────────────────
        for pat in patients:
            v = _vital_by_disease(pat.pathological_diagnosis or "")
            risk_score = min(100.0, v["news2_score"] * 10 + random.uniform(0, 30))
            level = "High" if risk_score >= 70 else "Medium" if risk_score >= 40 else "Low"
            comps = COMPLICATIONS.get(pat.pathological_diagnosis, ["General deterioration"])
            db.add(RiskPrediction(
                patient_id=pat.id, risk_score=round(risk_score, 1),
                risk_level=level, complications=", ".join(comps[:2]),
            ))

        db.commit()
        print("\n[OK] MQX Database fully seeded!")
        print(f"   Patients: {db.query(Patient).count()}")
        print(f"   Doctors : {db.query(Doctor).count()}")
        print(f"   Nurses  : {db.query(Nurse).count()}")
        print(f"   Wards   : {db.query(Ward).count()}")
        print(f"   Alerts  : {db.query(EmergencyAlert).count()}")
        print("\nDefault Logins:")
        print("  admin        / admin123")
        print("  doctor       / doctor123")
        print("  nurse        / nurse123")
        print("  receptionist / reception123")

    except Exception as e:
        db.rollback()
        print(f"[ERROR] Seed failed: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    print("[*] Seeding MQX Hospital database...")
    seed()