"""
app.py
------
MQX Platform – Flask REST API Server

Routes:
  /api/auth/login            POST
  /api/auth/register         POST
  /api/patients              GET  POST
  /api/patients/<id>         GET  PUT  DELETE
  /api/patients/<id>/vitals  GET  POST
  /api/queries/search        GET
  /api/queries/benchmark     GET
  /api/queries/logs          GET
  /api/analytics/models      GET
  /api/analytics/predict     POST
  /api/alerts                GET  PUT/<id>
  /api/notifications         GET
  /api/ai/chat               POST
  /api/reports/download/<type>  GET
  /api/dashboard/stats       GET
  /health                    GET
"""
import time
from datetime import datetime, timedelta
from functools import wraps

from flask import Flask, request, jsonify, make_response
from flask_cors import CORS
# pyrefly: ignore [missing-import]
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
from werkzeug.security import check_password_hash, generate_password_hash
from sqlalchemy.orm import joinedload

import config
from database import Base, engine, SessionLocal
from database import (
    User, Doctor, Nurse, Ward, Guardian, Patient,
    StaffAssignment, Appointment, Admission, MedicalRecord,
    Vital, Prescription, Notification, EmergencyAlert,
    AIChatHistory, QueryLog, RiskPrediction
)
import query_engine
import analytics
import ai_assistant
import reports

import os

# ── App setup ──────────────────────────────────────────────────────────────
Base.metadata.create_all(bind=engine)

_BASE_DIR = os.path.dirname(os.path.abspath(__file__))
_DIST_DIR = os.path.abspath(os.path.join(_BASE_DIR, "..", "frontend", "dist"))

app = Flask(__name__, static_folder=_DIST_DIR, static_url_path="")
app.config["JWT_SECRET_KEY"]         = config.JWT_SECRET_KEY
app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(seconds=config.JWT_ACCESS_EXPIRES)

CORS(app, origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:5000", "http://127.0.0.1:5000"],
     supports_credentials=True)
jwt = JWTManager(app)



def db_session():
    return SessionLocal()


def _log_query(db, user_id, text, qtype, ms):
    db.add(QueryLog(user_id=user_id, query_text=text,
                    query_type=qtype, execution_time_ms=ms))
    db.commit()


def _check_vitals_alerts(db, patient: Patient, vital: Vital):
    """Generate emergency alert if vitals breach critical thresholds."""
    triggered = []
    if vital.bp_systolic and vital.bp_systolic > 180:
        triggered.append("Hypertensive Crisis: BP Systolic > 180")
    if vital.blood_sugar and vital.blood_sugar > 400:
        triggered.append("Hyperglycaemic Emergency: Blood Sugar > 400")
    if vital.heart_rate and (vital.heart_rate < 40 or vital.heart_rate > 150):
        triggered.append("Cardiac Alert: Heart Rate out of range")
    if vital.spo2 and vital.spo2 < 88:
        triggered.append("Hypoxia Alert: SpO2 < 88%")
    if vital.news2_score and vital.news2_score >= 7:
        triggered.append(f"NEWS2 Critical Score: {vital.news2_score}")

    for msg in triggered:
        db.add(EmergencyAlert(
            patient_id=patient.id, ward_id=patient.ward_id,
            alert_type="Critical Vitals",
            message=f"[{patient.name}] {msg}",
            status="Unresolved",
        ))
    if triggered:
        db.commit()


# ── Auth ───────────────────────────────────────────────────────────────────
@app.route("/api/auth/login", methods=["POST"])
def login():
    data = request.json or {}
    db = db_session()
    try:
        user = db.query(User).filter(User.username == data.get("username")).first()
        if not user or not check_password_hash(user.password_hash, data.get("password", "")):
            return jsonify({"error": "Invalid credentials"}), 401
        token = create_access_token(identity=str(user.id),
                                    additional_claims={"role": user.role, "name": user.name})
        return jsonify({"token": token, "role": user.role, "name": user.name, "id": user.id})
    finally:
        db.close()


@app.route("/api/auth/register", methods=["POST"])
def register():
    data = request.json or {}
    db = db_session()
    try:
        if db.query(User).filter(User.username == data.get("username")).first():
            return jsonify({"error": "Username already taken"}), 409
        user = User(
            username=data["username"],
            password_hash=generate_password_hash(data["password"]),
            role=data.get("role", "Receptionist"),
            name=data.get("name", data["username"]),
            email=data.get("email", f"{data['username']}@mqx.hospital"),
        )
        db.add(user); db.commit()
        return jsonify({"message": "Registered successfully"}), 201
    finally:
        db.close()


# ── Dashboard Stats ────────────────────────────────────────────────────────
@app.route("/api/dashboard/stats", methods=["GET"])
@jwt_required()
def dashboard_stats():
    db = db_session()
    try:
        return jsonify({
            "patients":      db.query(Patient).count(),
            "active":        db.query(Patient).filter(Patient.status == "Active").count(),
            "critical":      db.query(Patient).filter(Patient.status == "Critical").count(),
            "discharged":    db.query(Patient).filter(Patient.status == "Discharged").count(),
            "doctors":       db.query(Doctor).filter(Doctor.status == "Active").count(),
            "nurses":        db.query(Nurse).filter(Nurse.status == "Active").count(),
            "wards":         db.query(Ward).count(),
            "alerts":        db.query(EmergencyAlert).filter(EmergencyAlert.status == "Unresolved").count(),
            "high_risk":     db.query(RiskPrediction).filter(RiskPrediction.risk_level == "High").count(),
            "disease_dist":  _disease_distribution(db),
        })
    finally:
        db.close()


def _disease_distribution(db):
    rows = db.query(Patient.pathological_diagnosis).all()
    dist = {}
    for (d,) in rows:
        if d:
            dist[d] = dist.get(d, 0) + 1
    return [{"name": k, "count": v} for k, v in sorted(dist.items(), key=lambda x: -x[1])[:10]]


# ── Patients ───────────────────────────────────────────────────────────────
@app.route("/api/patients", methods=["GET"])
@jwt_required()
def list_patients():
    db = db_session()
    try:
        t0   = time.perf_counter()
        page = int(request.args.get("page", 1))
        size = int(request.args.get("size", 20))
        q    = request.args.get("q", "")
        status_f = request.args.get("status", "")
        ward_f   = request.args.get("ward", "")

        query = db.query(Patient).options(
            joinedload(Patient.doctor), joinedload(Patient.ward)
        )
        if q:
            query = query.filter(
                Patient.name.ilike(f"%{q}%") |
                Patient.pathological_diagnosis.ilike(f"%{q}%")
            )
        if status_f:
            query = query.filter(Patient.status == status_f)
        if ward_f:
            query = query.join(Ward).filter(Ward.name.ilike(f"%{ward_f}%"))

        total = query.count()
        pats  = query.offset((page - 1) * size).limit(size).all()
        ms    = round((time.perf_counter() - t0) * 1000, 2)

        _log_query(db, None, f"Patient list (q={q})", "SELECT", ms)

        return jsonify({
            "total": total, "page": page, "size": size,
            "execution_ms": ms,
            "patients": [_pat_summary(p) for p in pats],
        })
    finally:
        db.close()


def _pat_summary(p: Patient) -> dict:
    return {
        "id": p.id, "name": p.name, "age": p.age, "gender": p.gender,
        "blood_group": p.blood_group, "diagnosis": p.pathological_diagnosis,
        "doctor": p.doctor.name if p.doctor else None,
        "ward": p.ward.name if p.ward else None,
        "bed": p.bed_number, "status": p.status,
        "admission_date": p.admission_date.isoformat() if p.admission_date else None,
    }


@app.route("/api/patients/<int:pid>", methods=["GET"])
@jwt_required()
def get_patient(pid):
    db = db_session()
    try:
        p = db.query(Patient).options(
            joinedload(Patient.doctor), joinedload(Patient.ward), joinedload(Patient.guardian)
        ).filter(Patient.id == pid).first()
        if not p:
            return jsonify({"error": "Not found"}), 404
        data = _pat_summary(p)
        data["guardian"] = {
            "name": p.guardian.name, "phone": p.guardian.phone,
            "relationship": p.guardian.relation,
        } if p.guardian else None
        return jsonify(data)
    finally:
        db.close()


@app.route("/api/patients", methods=["POST"])
@jwt_required()
def create_patient():
    data = request.json or {}
    db = db_session()
    try:
        doctor  = db.query(Doctor).first()
        ward    = db.query(Ward).first()
        guardian = Guardian(
            name=data.get("guardian_name", "Unknown"),
            phone=data.get("guardian_phone", "0000000000"),
            relation=data.get("guardian_relation", "Family"),
        )
        db.add(guardian); db.flush()
        p = Patient(
            name=data["name"], age=int(data["age"]),
            gender=data.get("gender", "Male"),
            blood_group=data.get("blood_group"),
            pathological_diagnosis=data.get("diagnosis"),
            doctor_id=data.get("doctor_id") or (doctor.id if doctor else None),
            ward_id=data.get("ward_id") or (ward.id if ward else None),
            bed_number=data.get("bed_number", "1"),
            status=data.get("status", "Active"),
            guardian_id=guardian.id,
        )
        db.add(p); db.commit()
        return jsonify({"id": p.id, "message": "Patient created"}), 201
    finally:
        db.close()


@app.route("/api/patients/<int:pid>", methods=["PUT"])
@jwt_required()
def update_patient(pid):
    data = request.json or {}
    db = db_session()
    try:
        p = db.query(Patient).filter(Patient.id == pid).first()
        if not p:
            return jsonify({"error": "Not found"}), 404
        for field in ["name", "age", "gender", "blood_group", "pathological_diagnosis",
                      "status", "bed_number", "doctor_id", "ward_id"]:
            if field in data:
                setattr(p, field, data[field])
        db.commit()
        return jsonify({"message": "Updated"})
    finally:
        db.close()


@app.route("/api/patients/<int:pid>", methods=["DELETE"])
@jwt_required()
def delete_patient(pid):
    db = db_session()
    try:
        p = db.query(Patient).filter(Patient.id == pid).first()
        if not p:
            return jsonify({"error": "Not found"}), 404
        db.delete(p); db.commit()
        return jsonify({"message": "Deleted"})
    finally:
        db.close()


# ── Vitals ─────────────────────────────────────────────────────────────────
@app.route("/api/patients/<int:pid>/vitals", methods=["GET"])
@jwt_required()
def list_vitals(pid):
    db = db_session()
    try:
        vs = db.query(Vital).filter(Vital.patient_id == pid).order_by(Vital.recorded_at.desc()).limit(20).all()
        return jsonify([{
            "id": v.id, "recorded_at": v.recorded_at.isoformat(),
            "heart_rate": v.heart_rate, "bp_systolic": v.bp_systolic,
            "bp_diastolic": v.bp_diastolic, "blood_sugar": v.blood_sugar,
            "temperature": v.temperature, "spo2": v.spo2,
            "respiratory_rate": v.respiratory_rate,
            "news2_score": v.news2_score, "status": v.status,
        } for v in vs])
    finally:
        db.close()


@app.route("/api/patients/<int:pid>/vitals", methods=["POST"])
@jwt_required()
def add_vital(pid):
    data = request.json or {}
    db = db_session()
    try:
        p = db.query(Patient).filter(Patient.id == pid).first()
        if not p:
            return jsonify({"error": "Patient not found"}), 404

        hr  = float(data.get("heart_rate", 75))
        sys = float(data.get("bp_systolic", 120))
        dia = float(data.get("bp_diastolic", 80))
        sp2 = float(data.get("spo2", 98))
        rr  = float(data.get("respiratory_rate", 16))
        tmp = float(data.get("temperature", 37.0))
        sug = float(data.get("blood_sugar", 100))

        news2 = 0
        if sp2 < 92:            news2 += 3
        elif sp2 < 94:          news2 += 1
        if hr < 50 or hr > 130: news2 += 3
        elif hr > 110:          news2 += 1
        if rr < 8 or rr > 25:  news2 += 3
        elif rr > 20:           news2 += 2
        if sys < 90:            news2 += 3
        if tmp > 39.1:          news2 += 2
        status = "Critical" if news2 >= 7 else "Warning" if news2 >= 4 else "Normal"

        v = Vital(
            patient_id=pid, recorded_at=datetime.utcnow(),
            heart_rate=hr, bp_systolic=sys, bp_diastolic=dia,
            blood_sugar=sug, temperature=tmp, spo2=sp2,
            respiratory_rate=rr, news2_score=news2, status=status,
        )
        db.add(v); db.flush()
        _check_vitals_alerts(db, p, v)
        db.commit()
        return jsonify({"id": v.id, "news2_score": news2, "status": status}), 201
    finally:
        db.close()


# ── Queries ────────────────────────────────────────────────────────────────
@app.route("/api/queries/search", methods=["GET"])
@jwt_required()
def query_search():
    qtype = request.args.get("type", "all")
    db = db_session()
    t0 = time.perf_counter()
    try:
        q = db.query(Patient).options(joinedload(Patient.doctor), joinedload(Patient.ward))
        if qtype == "icu":
            q = q.join(Ward).filter(Ward.name.ilike("%ICU%"))
        elif qtype == "diabetic":
            q = q.filter(Patient.pathological_diagnosis.ilike("%Diabetes%"))
        elif qtype == "high_risk":
            high_ids = [r.patient_id for r in
                        db.query(RiskPrediction).filter(RiskPrediction.risk_level == "High").all()]
            q = q.filter(Patient.id.in_(high_ids))
        elif qtype == "bp_high":
            high_ids = [v.patient_id for v in
                        db.query(Vital).filter(Vital.bp_systolic > 150).all()]
            q = q.filter(Patient.id.in_(high_ids))
        elif qtype == "critical":
            q = q.filter(Patient.status == "Critical")
        elif qtype == "dr_sharma":
            q = q.join(Doctor).filter(Doctor.name.ilike("%Sharma%"))

        pats = q.limit(30).all()
        ms   = round((time.perf_counter() - t0) * 1000, 2)
        _log_query(db, None, f"Clinical search: {qtype}", "SEARCH", ms)

        return jsonify({
            "query_type": qtype, "count": len(pats),
            "execution_ms": ms,
            "patients": [_pat_summary(p) for p in pats],
        })
    finally:
        db.close()


@app.route("/api/queries/benchmark", methods=["GET"])
@jwt_required()
def query_benchmark():
    result = query_engine.run_benchmark()
    return jsonify(result)


@app.route("/api/queries/logs", methods=["GET"])
@jwt_required()
def query_logs():
    db = db_session()
    try:
        logs = db.query(QueryLog).order_by(QueryLog.created_at.desc()).limit(50).all()
        return jsonify([{
            "id": l.id, "query": l.query_text, "type": l.query_type,
            "ms": l.execution_time_ms,
            "time": l.created_at.isoformat(),
        } for l in logs])
    finally:
        db.close()


# ── Analytics ──────────────────────────────────────────────────────────────
@app.route("/api/analytics/models", methods=["GET"])
@jwt_required()
def model_accuracies():
    return jsonify(analytics.get_model_accuracies())


@app.route("/api/analytics/predict", methods=["POST"])
@jwt_required()
def predict_risk():
    data = request.json or {}
    result = analytics.predict_risk(
        age=float(data.get("age", 50)),
        heart_rate=float(data.get("heart_rate", 80)),
        bp_systolic=float(data.get("bp_systolic", 120)),
        bp_diastolic=float(data.get("bp_diastolic", 80)),
        blood_sugar=float(data.get("blood_sugar", 100)),
        temperature=float(data.get("temperature", 37.0)),
        spo2=float(data.get("spo2", 98)),
        respiratory_rate=float(data.get("respiratory_rate", 16)),
        diagnosis=data.get("diagnosis", ""),
    )
    # Optionally save prediction for a patient
    if pid := data.get("patient_id"):
        db = db_session()
        try:
            db.add(RiskPrediction(
                patient_id=int(pid),
                risk_score=result["risk_score"],
                risk_level=result["risk_level"],
                complications=", ".join(result["complications"]),
            ))
            db.commit()
        finally:
            db.close()
    return jsonify(result)


# ── Alerts ─────────────────────────────────────────────────────────────────
@app.route("/api/alerts", methods=["GET"])
@jwt_required()
def list_alerts():
    db = db_session()
    try:
        status_f = request.args.get("status", "")
        q = db.query(EmergencyAlert).options(
            joinedload(EmergencyAlert.patient)
        ).order_by(EmergencyAlert.created_at.desc())
        if status_f:
            q = q.filter(EmergencyAlert.status == status_f)
        alerts = q.limit(50).all()
        return jsonify([{
            "id": a.id, "patient": a.patient.name if a.patient else None,
            "type": a.alert_type, "message": a.message,
            "status": a.status, "created_at": a.created_at.isoformat(),
        } for a in alerts])
    finally:
        db.close()


@app.route("/api/alerts/<int:aid>", methods=["PUT"])
@jwt_required()
def resolve_alert(aid):
    db = db_session()
    try:
        a = db.query(EmergencyAlert).filter(EmergencyAlert.id == aid).first()
        if not a:
            return jsonify({"error": "Not found"}), 404
        a.status = "Resolved"; db.commit()
        return jsonify({"message": "Alert resolved"})
    finally:
        db.close()


# ── Notifications ──────────────────────────────────────────────────────────
@app.route("/api/notifications", methods=["GET"])
@jwt_required()
def list_notifications():
    user_id = get_jwt_identity()
    db = db_session()
    try:
        notes = db.query(Notification).filter(
            Notification.user_id == int(user_id)
        ).order_by(Notification.created_at.desc()).limit(30).all()
        return jsonify([{
            "id": n.id, "message": n.message, "type": n.notif_type,
            "is_read": n.is_read, "created_at": n.created_at.isoformat(),
        } for n in notes])
    finally:
        db.close()


# ── Doctors & Nurses ───────────────────────────────────────────────────────
@app.route("/api/doctors", methods=["GET"])
@jwt_required()
def list_doctors():
    db = db_session()
    try:
        docs = db.query(Doctor).all()
        return jsonify([{"id": d.id, "name": d.name, "specialization": d.specialization,
                         "phone": d.phone, "status": d.status} for d in docs])
    finally:
        db.close()


@app.route("/api/nurses", methods=["GET"])
@jwt_required()
def list_nurses():
    db = db_session()
    try:
        nurses = db.query(Nurse).all()
        return jsonify([{"id": n.id, "name": n.name, "department": n.department,
                         "phone": n.phone, "status": n.status} for n in nurses])
    finally:
        db.close()


@app.route("/api/wards", methods=["GET"])
@jwt_required()
def list_wards():
    db = db_session()
    try:
        wards = db.query(Ward).all()
        return jsonify([{"id": w.id, "name": w.name, "type": w.ward_type,
                         "capacity": w.capacity, "occupancy": w.current_occupancy} for w in wards])
    finally:
        db.close()


# ── AI Chat ────────────────────────────────────────────────────────────────
@app.route("/api/ai/chat", methods=["POST"])
@jwt_required()
def ai_chat():
    data = request.json or {}
    prompt     = data.get("message", "")
    session_id = data.get("session_id", "default")
    user_id    = get_jwt_identity()

    result = ai_assistant.get_response(prompt, session_id)

    db = db_session()
    try:
        db.add(AIChatHistory(user_id=int(user_id), session_id=session_id,
                              message=prompt,            sender="user"))
        db.add(AIChatHistory(user_id=int(user_id), session_id=session_id,
                              message=result["response"], sender="assistant"))
        db.commit()
    finally:
        db.close()

    return jsonify(result)


@app.route("/api/ai/history", methods=["GET"])
@jwt_required()
def ai_history():
    user_id = get_jwt_identity()
    db = db_session()
    try:
        hist = (db.query(AIChatHistory)
                  .filter(AIChatHistory.user_id == int(user_id))
                  .order_by(AIChatHistory.created_at.asc())
                  .limit(100).all())
        return jsonify([{"sender": h.sender, "message": h.message,
                         "time": h.created_at.isoformat()} for h in hist])
    finally:
        db.close()


# ── Reports ────────────────────────────────────────────────────────────────
@app.route("/api/reports/download/<rtype>", methods=["GET"])
@jwt_required()
def download_report(rtype):
    pid = request.args.get("patient_id")
    pdf = None

    if rtype == "patient" and pid:
        pdf = reports.generate_patient_pdf(int(pid))
    elif rtype == "ward":
        pdf = reports.generate_ward_pdf()
    elif rtype == "doctor":
        pdf = reports.generate_doctor_pdf()
    elif rtype == "summary":
        pdf = reports.generate_hospital_summary_pdf()
    elif rtype == "risk":
        pdf = reports.generate_risk_pdf()

    if not pdf:
        return jsonify({"error": "Could not generate report"}), 400

    resp = make_response(pdf)
    resp.headers["Content-Type"]        = "application/pdf"
    resp.headers["Content-Disposition"] = f'attachment; filename="mqx_{rtype}_report.pdf"'
    return resp


# ── Health ─────────────────────────────────────────────────────────────────
@app.route("/", methods=["GET"])
def index():
    return app.send_static_file("index.html")


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "platform": "MQX v1.0"})


# ── Run ────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    app.run(debug=config.DEBUG, port=config.PORT)