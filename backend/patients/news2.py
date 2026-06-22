"""
patients/news2.py
-----------------
Full National Early Warning Score 2 (NEWS2) implementation.

Scoring reference:
  Respiration Rate   ≤8→3, 9-11→1, 12-20→0, 21-24→2, ≥25→3
  SpO2 (Scale 1)     ≤91→3, 92-93→2, 94-95→1, ≥96→0
  Systolic BP        ≤90→3, 91-100→2, 101-110→1, 111-219→0, ≥220→3
  Heart Rate         ≤40→3, 41-50→1, 51-90→0, 91-110→1, 111-130→2, ≥131→3
  Consciousness      A→0, any V/P/U→3
  Temperature        ≤35.0→3, 35.1-36.0→1, 36.1-38.0→0, 38.1-39.0→1, ≥39.1→2
"""
from dataclasses import dataclass


@dataclass
class NEWS2Result:
    total_score: int
    urgency_flag: bool      # True if ANY single parameter scores 3
    risk_level: str         # "low" | "medium" | "high"
    component_scores: dict


def _score_respiration(rr: int) -> int:
    if rr <= 8:
        return 3
    if 9 <= rr <= 11:
        return 1
    if 12 <= rr <= 20:
        return 0
    if 21 <= rr <= 24:
        return 2
    return 3  # ≥ 25


def _score_spo2(spo2: float) -> int:
    if spo2 <= 91:
        return 3
    if 92 <= spo2 <= 93:
        return 2
    if 94 <= spo2 <= 95:
        return 1
    return 0  # ≥ 96


def _score_systolic_bp(sbp: int) -> int:
    if sbp <= 90:
        return 3
    if 91 <= sbp <= 100:
        return 2
    if 101 <= sbp <= 110:
        return 1
    if 111 <= sbp <= 219:
        return 0
    return 3  # ≥ 220


def _score_heart_rate(hr: int) -> int:
    if hr <= 40:
        return 3
    if 41 <= hr <= 50:
        return 1
    if 51 <= hr <= 90:
        return 0
    if 91 <= hr <= 110:
        return 1
    if 111 <= hr <= 130:
        return 2
    return 3  # ≥ 131


def _score_consciousness(level: str) -> int:
    return 0 if level.upper() == "A" else 3


def _score_temperature(temp: float) -> int:
    if temp <= 35.0:
        return 3
    if 35.1 <= temp <= 36.0:
        return 1
    if 36.1 <= temp <= 38.0:
        return 0
    if 38.1 <= temp <= 39.0:
        return 1
    return 2  # ≥ 39.1


def calculate_news2(
    respiratory_rate: int,
    spo2: float,
    bp_systolic: int,
    heart_rate: int,
    consciousness_level: str,
    temperature: float,
) -> NEWS2Result:
    scores = {
        "respiratory_rate": _score_respiration(respiratory_rate),
        "spo2": _score_spo2(spo2),
        "bp_systolic": _score_systolic_bp(bp_systolic),
        "heart_rate": _score_heart_rate(heart_rate),
        "consciousness": _score_consciousness(consciousness_level),
        "temperature": _score_temperature(temperature),
    }

    total = sum(scores.values())
    urgency_flag = any(s == 3 for s in scores.values())

    if total <= 4:
        risk = "low"
    elif total <= 6:
        risk = "medium"
    else:
        risk = "high"

    return NEWS2Result(
        total_score=total,
        urgency_flag=urgency_flag,
        risk_level=risk,
        component_scores=scores,
    )
