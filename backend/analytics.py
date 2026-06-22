"""
analytics.py
------------
MQX Platform – Machine Learning Predictive Analytics Engine

Trains three Scikit-Learn classifiers on a synthetic clinical dataset:
  • Random Forest Classifier
  • Decision Tree Classifier
  • Logistic Regression

Provides:
  • predict_risk(vitals_dict) → {risk_score, risk_level, complications, model_scores}
  • get_model_accuracies()    → {rf_acc, dt_acc, lr_acc}
"""
import random
import numpy as np
from sklearn.ensemble         import RandomForestClassifier
from sklearn.tree             import DecisionTreeClassifier
from sklearn.linear_model     import LogisticRegression
from sklearn.model_selection  import train_test_split
from sklearn.preprocessing    import LabelEncoder

random.seed(42)
np.random.seed(42)

DISEASE_LIST = [
    "Diabetes Mellitus", "Hypertension", "Asthma", "Heart Disease",
    "Pneumonia", "Kidney Disease", "Viral Fever", "COVID History",
    "Stroke Recovery", "COPD",
]

COMPLICATIONS = {
    "Diabetes Mellitus":  ["Diabetic Ketoacidosis", "Hypoglycemia Coma", "Neuropathy Progression"],
    "Hypertension":       ["Hypertensive Crisis",   "Stroke Risk Spike",  "Renal Impairment"],
    "Asthma":             ["Acute Bronchospasm",    "Status Asthmaticus", "Hypoxia"],
    "Heart Disease":      ["Myocardial Infarction", "Cardiac Arrest",     "CHF"],
    "Pneumonia":          ["Sepsis",                "Pleural Effusion",   "ARDS"],
    "Kidney Disease":     ["Acute Kidney Injury",   "Hyperkalemia",       "Uremic Syndrome"],
    "Viral Fever":        ["Dehydration",           "Febrile Seizure",    "Secondary Infection"],
    "COVID History":      ["Pulmonary Fibrosis",    "Thromboembolism",    "Myocarditis"],
    "Stroke Recovery":    ["Recurrent Ischemia",    "DVT",                "Aspiration Pneumonia"],
    "COPD":               ["Respiratory Failure",   "Cor Pulmonale",      "Pneumothorax"],
}

# ── Synthetic training data ────────────────────────────────────────────────

def _generate_training_data(n: int = 3000):
    data = []
    for _ in range(n):
        age     = random.randint(3,  90)
        disease = random.choice(DISEASE_LIST)
        hr      = random.randint(55, 105)
        sys     = random.randint(100, 160)
        dia     = random.randint(65,  95)
        sug     = random.uniform(80,  200)
        tmp     = round(random.uniform(36.0, 38.5), 1)
        sp2     = random.uniform(94,  100)
        rr      = random.randint(12,  20)

        # Skew features toward disease
        if "hypertension" in disease.lower():
            sys  = random.randint(140, 190)
            dia  = random.randint(90,  120)
        elif "diabetes" in disease.lower():
            sug  = random.uniform(200, 380)
        elif "heart" in disease.lower():
            hr   = random.choice([random.randint(45, 55), random.randint(105, 135)])
        elif any(x in disease.lower() for x in ["asthma", "copd", "pneumonia"]):
            sp2  = random.uniform(88,  93)
            rr   = random.randint(22, 30)
        elif "fever" in disease.lower():
            tmp  = round(random.uniform(38.5, 40.2), 1)
        elif "sepsis" in disease.lower() or "kidney" in disease.lower():
            hr   = random.randint(110, 145)
            sys  = random.randint(80,  100)

        # NEWS2 score → risk level label
        news2 = 0
        if sp2 < 92:            news2 += 3
        elif sp2 < 94:          news2 += 1
        if hr < 50 or hr > 130: news2 += 3
        elif hr > 110:          news2 += 1
        if rr < 8 or rr > 25:  news2 += 3
        elif rr > 20:           news2 += 2
        if sys < 90:            news2 += 3
        if tmp > 39.1:          news2 += 2

        label = 2 if news2 >= 7 else (1 if news2 >= 4 else 0)
        data.append([age, hr, sys, dia, sug, tmp, sp2, rr, label])

    arr = np.array(data)
    return arr[:, :-1], arr[:, -1]


# ── Train models once at module level ─────────────────────────────────────
X, y = _generate_training_data(3000)
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

_rf = RandomForestClassifier(n_estimators=100, random_state=42)
_dt = DecisionTreeClassifier(max_depth=8, random_state=42)
_lr = LogisticRegression(max_iter=500, random_state=42)

_rf.fit(X_train, y_train)
_dt.fit(X_train, y_train)
_lr.fit(X_train, y_train)

RF_ACC = round(_rf.score(X_test, y_test) * 100, 1)
DT_ACC = round(_dt.score(X_test, y_test) * 100, 1)
LR_ACC = round(_lr.score(X_test, y_test) * 100, 1)

LEVEL_MAP  = {0: "Low", 1: "Medium", 2: "High"}
LEVEL_RISK = {0: (5,  35), 1: (40, 70), 2: (75, 100)}


def get_model_accuracies() -> dict:
    return {
        "Random Forest":     RF_ACC,
        "Decision Tree":     DT_ACC,
        "Logistic Regression": LR_ACC,
    }


def predict_risk(age: float, heart_rate: float, bp_systolic: float,
                 bp_diastolic: float, blood_sugar: float, temperature: float,
                 spo2: float, respiratory_rate: float,
                 diagnosis: str = "") -> dict:
    """
    Predict patient clinical risk using the ensemble of trained models.
    Returns risk_score, risk_level, complications, and model detail.
    """
    features = np.array([[age, heart_rate, bp_systolic, bp_diastolic,
                           blood_sugar, temperature, spo2, respiratory_rate]])

    rf_pred = int(_rf.predict(features)[0])
    dt_pred = int(_dt.predict(features)[0])
    lr_pred = int(_lr.predict(features)[0])

    # Majority vote for final prediction
    votes      = [rf_pred, dt_pred, lr_pred]
    final_pred = max(set(votes), key=votes.count)
    level_str  = LEVEL_MAP[final_pred]

    # Risk score: weighted by RF probability + some jitter
    rf_probs   = _rf.predict_proba(features)[0]
    risk_score = round(float(rf_probs[2]) * 70 + float(rf_probs[1]) * 40 +
                       float(rf_probs[0]) * 10 + random.uniform(-3, 3), 1)
    risk_score = max(0.0, min(100.0, risk_score))

    comps = COMPLICATIONS.get(diagnosis, ["Monitor closely", "Possible deterioration"])[:2]

    return {
        "risk_score":    risk_score,
        "risk_level":    level_str,
        "complications": comps,
        "models": {
            "Random Forest":     {"prediction": LEVEL_MAP[rf_pred], "accuracy": RF_ACC},
            "Decision Tree":     {"prediction": LEVEL_MAP[dt_pred], "accuracy": DT_ACC},
            "Logistic Regression": {"prediction": LEVEL_MAP[lr_pred], "accuracy": LR_ACC},
        },
    }


if __name__ == "__main__":
    import json
    print("Model Accuracies:", get_model_accuracies())
    sample = predict_risk(age=62, heart_rate=110, bp_systolic=165,
                          bp_diastolic=100, blood_sugar=280, temperature=37.8,
                          spo2=93, respiratory_rate=22, diagnosis="Hypertension")
    print(json.dumps(sample, indent=2))