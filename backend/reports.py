"""
reports.py
----------
MQX Platform – ReportLab PDF Report Generation Engine

Generates five types of clinical PDF reports:
  1. Patient Case History
  2. Ward Occupancy & Nurse Assignments
  3. Physician Workload Profile
  4. Executive Hospital Summary
  5. AI Risk Classification Report
"""
import io
from datetime import datetime

from reportlab.lib.pagesizes  import letter
from reportlab.lib            import colors
from reportlab.lib.styles     import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units      import inch
from reportlab.platypus       import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
)
from reportlab.lib.enums      import TA_CENTER, TA_LEFT

from database import SessionLocal
from database import (
    Patient, Doctor, Nurse, Ward, Vital, Prescription,
    MedicalRecord, EmergencyAlert, RiskPrediction, Admission
)

# ── Colour palette ─────────────────────────────────────────────────────────
DARK_BLUE  = colors.HexColor("#0F172A")
CYAN       = colors.HexColor("#06B6D4")
MID_BLUE   = colors.HexColor("#1E40AF")
LIGHT_BLUE = colors.HexColor("#DBEAFE")
SLATE      = colors.HexColor("#64748B")
WHITE      = colors.white
GREEN      = colors.HexColor("#10B981")
RED        = colors.HexColor("#EF4444")
AMBER      = colors.HexColor("#F59E0B")


def _styles():
    s = getSampleStyleSheet()
    s.add(ParagraphStyle("MQXTitle",   fontName="Helvetica-Bold",   fontSize=20,
                          textColor=DARK_BLUE, alignment=TA_CENTER, spaceAfter=6))
    s.add(ParagraphStyle("MQXSub",     fontName="Helvetica",        fontSize=11,
                          textColor=SLATE,    alignment=TA_CENTER, spaceAfter=12))
    s.add(ParagraphStyle("SectionHdr", fontName="Helvetica-Bold",   fontSize=13,
                          textColor=MID_BLUE, spaceAfter=6, spaceBefore=14))
    s.add(ParagraphStyle("Body",       fontName="Helvetica",        fontSize=10,
                          textColor=DARK_BLUE, leading=14))
    return s


def _header_footer(canvas, doc):
    canvas.saveState()
    canvas.setFont("Helvetica-Bold", 9)
    canvas.setFillColor(DARK_BLUE)
    canvas.drawString(54, 752, "MQX ─ Medical Query Processing & Analytics Platform")
    canvas.setStrokeColor(CYAN); canvas.setLineWidth(1)
    canvas.line(54, 748, 558, 748)
    canvas.setFont("Helvetica", 8); canvas.setFillColor(SLATE)
    canvas.drawString(54, 28, f"Generated: {datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')}")
    canvas.drawRightString(558, 28, f"Page {doc.page}")
    canvas.line(54, 42, 558, 42)
    canvas.restoreState()


def _tbl_style(header_color=DARK_BLUE):
    return TableStyle([
        ("BACKGROUND",  (0, 0), (-1,  0),  header_color),
        ("TEXTCOLOR",   (0, 0), (-1,  0),  WHITE),
        ("FONTNAME",    (0, 0), (-1,  0),  "Helvetica-Bold"),
        ("FONTSIZE",    (0, 0), (-1, -1),  9),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, LIGHT_BLUE]),
        ("GRID",        (0, 0), (-1, -1),  0.4, SLATE),
        ("VALIGN",      (0, 0), (-1, -1),  "MIDDLE"),
        ("PADDING",     (0, 0), (-1, -1),  5),
    ])


def _build(story, buffer):
    doc = SimpleDocTemplate(buffer, pagesize=letter,
                            leftMargin=54, rightMargin=54,
                            topMargin=72, bottomMargin=54)
    doc.build(story, onFirstPage=_header_footer, onLaterPages=_header_footer)


# ── 1. Patient Case History ────────────────────────────────────────────────
def generate_patient_pdf(patient_id: int) -> bytes | None:
    db = SessionLocal()
    try:
        pat = db.query(Patient).filter(Patient.id == patient_id).first()
        if not pat:
            return None
        s = _styles(); story = []

        story.append(Paragraph("Patient Case History", s["MQXTitle"]))
        story.append(Paragraph(f"MQX Hospital – Confidential Medical Report", s["MQXSub"]))
        story.append(Spacer(1, 10))

        info = [
            ["Field", "Detail"],
            ["Name", pat.name], ["Age / Gender", f"{pat.age} / {pat.gender}"],
            ["Blood Group", pat.blood_group or "─"], ["Diagnosis", pat.pathological_diagnosis or "─"],
            ["Ward", pat.ward.name if pat.ward else "─"],
            ["Bed", pat.bed_number or "─"], ["Status", pat.status],
            ["Admitted", pat.admission_date.strftime("%d-%b-%Y") if pat.admission_date else "─"],
            ["Doctor", pat.doctor.name if pat.doctor else "─"],
            ["Guardian", pat.guardian.name if pat.guardian else "─"],
        ]
        tbl = Table(info, colWidths=[2 * inch, 4.5 * inch])
        tbl.setStyle(_tbl_style(MID_BLUE)); story.append(tbl); story.append(Spacer(1, 14))

        # Vitals
        vitals = db.query(Vital).filter(Vital.patient_id == patient_id).order_by(Vital.recorded_at.desc()).limit(10).all()
        if vitals:
            story.append(Paragraph("Recent Vital Signs (last 10)", s["SectionHdr"]))
            rows = [["Date/Time", "HR", "BP", "Sugar", "Temp", "SpO2", "NEWS2", "Status"]]
            for v in vitals:
                rows.append([
                    v.recorded_at.strftime("%d-%b %H:%M"),
                    str(int(v.heart_rate or 0)),
                    f"{int(v.bp_systolic or 0)}/{int(v.bp_diastolic or 0)}",
                    f"{v.blood_sugar or 0:.0f}",
                    f"{v.temperature or 0:.1f}°C",
                    f"{v.spo2 or 0:.0f}%",
                    str(v.news2_score),
                    v.status,
                ])
            tbl = Table(rows, colWidths=[1.3*inch,0.6*inch,0.8*inch,0.7*inch,0.8*inch,0.7*inch,0.6*inch,0.9*inch])
            tbl.setStyle(_tbl_style()); story.append(tbl); story.append(Spacer(1, 14))

        # Prescriptions
        rxs = db.query(Prescription).filter(Prescription.patient_id == patient_id).all()
        if rxs:
            story.append(Paragraph("Prescriptions", s["SectionHdr"]))
            rows = [["Medication", "Dosage", "Frequency", "Duration", "Status"]]
            for rx in rxs:
                rows.append([rx.medication_name, rx.dosage or "─", rx.frequency or "─",
                             rx.duration or "─", rx.status])
            tbl = Table(rows, colWidths=[2*inch,0.9*inch,1.3*inch,1.0*inch,0.8*inch])
            tbl.setStyle(_tbl_style(GREEN)); story.append(tbl)

        buf = io.BytesIO()
        _build(story, buf)
        return buf.getvalue()
    finally:
        db.close()


# ── 2. Ward Report ─────────────────────────────────────────────────────────
def generate_ward_pdf() -> bytes:
    db = SessionLocal()
    try:
        s = _styles(); story = []
        story.append(Paragraph("Ward Occupancy & Nurse Assignments", s["MQXTitle"]))
        story.append(Paragraph("MQX Hospital – Operational Report", s["MQXSub"]))
        story.append(Spacer(1, 10))
        wards = db.query(Ward).all()
        rows  = [["Ward", "Type", "Capacity", "Occupied", "% Full"]]
        for w in wards:
            pct = f"{int(w.current_occupancy/w.capacity*100)}%" if w.capacity else "─"
            rows.append([w.name, w.ward_type, w.capacity, w.current_occupancy, pct])
        tbl = Table(rows, colWidths=[2*inch,1.2*inch,1*inch,1*inch,0.8*inch])
        tbl.setStyle(_tbl_style()); story.append(tbl)
        buf = io.BytesIO(); _build(story, buf); return buf.getvalue()
    finally:
        db.close()


# ── 3. Doctor Report ───────────────────────────────────────────────────────
def generate_doctor_pdf() -> bytes:
    db = SessionLocal()
    try:
        s = _styles(); story = []
        story.append(Paragraph("Physician Workload Profile", s["MQXTitle"]))
        story.append(Paragraph("MQX Hospital – Doctor Report", s["MQXSub"]))
        story.append(Spacer(1, 10))
        doctors = db.query(Doctor).all()
        rows = [["Doctor", "Specialization", "Patients", "Status"]]
        for d in doctors:
            pat_count = db.query(Patient).filter(Patient.doctor_id == d.id).count()
            rows.append([d.name, d.specialization, pat_count, d.status])
        tbl = Table(rows, colWidths=[2*inch,1.8*inch,0.9*inch,0.9*inch])
        tbl.setStyle(_tbl_style(MID_BLUE)); story.append(tbl)
        buf = io.BytesIO(); _build(story, buf); return buf.getvalue()
    finally:
        db.close()


# ── 4. Hospital Summary ────────────────────────────────────────────────────
def generate_hospital_summary_pdf() -> bytes:
    db = SessionLocal()
    try:
        s = _styles(); story = []
        story.append(Paragraph("Executive Hospital Summary", s["MQXTitle"]))
        story.append(Paragraph(f"MQX Hospital – {datetime.utcnow().strftime('%B %Y')}", s["MQXSub"]))
        story.append(Spacer(1, 10))
        stats = [
            ["Metric", "Value"],
            ["Total Patients",    db.query(Patient).count()],
            ["Active Patients",   db.query(Patient).filter(Patient.status == "Active").count()],
            ["Critical Patients", db.query(Patient).filter(Patient.status == "Critical").count()],
            ["Total Doctors",     db.query(Doctor).count()],
            ["Total Nurses",      db.query(Nurse).count()],
            ["Total Wards",       db.query(Ward).count()],
            ["Emergency Alerts",  db.query(EmergencyAlert).filter(EmergencyAlert.status == "Unresolved").count()],
        ]
        tbl = Table(stats, colWidths=[3*inch, 2*inch])
        tbl.setStyle(_tbl_style(DARK_BLUE)); story.append(tbl)
        buf = io.BytesIO(); _build(story, buf); return buf.getvalue()
    finally:
        db.close()


# ── 5. Risk Analysis Report ────────────────────────────────────────────────
def generate_risk_pdf() -> bytes:
    db = SessionLocal()
    try:
        s = _styles(); story = []
        story.append(Paragraph("AI Risk Classification Report", s["MQXTitle"]))
        story.append(Paragraph("MQX Hospital – ML Predictive Analytics", s["MQXSub"]))
        story.append(Spacer(1, 10))
        preds = (db.query(RiskPrediction)
                   .order_by(RiskPrediction.risk_score.desc())
                   .limit(30).all())
        rows = [["Patient", "Diagnosis", "Risk Score", "Level", "Complications"]]
        for rp in preds:
            pat = rp.patient
            rows.append([
                pat.name if pat else "─",
                (pat.pathological_diagnosis or "─")[:30] if pat else "─",
                f"{rp.risk_score:.1f}",
                rp.risk_level,
                (rp.complications or "─")[:35],
            ])
        tbl = Table(rows, colWidths=[1.5*inch,1.8*inch,0.8*inch,0.7*inch,2.2*inch])
        tbl.setStyle(_tbl_style(RED)); story.append(tbl)
        buf = io.BytesIO(); _build(story, buf); return buf.getvalue()
    finally:
        db.close()