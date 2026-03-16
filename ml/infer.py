"""
infer.py
--------
Reads a single applicant JSON object from stdin, applies the saved
preprocessing artefacts (label_encoders.pkl, scaler.pkl), runs
model.pkl to get a default probability, computes SHAP values via
TreeExplainer, and writes a JSON object to stdout:

{
  "score": 0.72,
  "top_features": [
    {"feature": "credit_amount", "shap_value": 0.41, "actual_value": 12000},
    {"feature": "duration",      "shap_value": 0.28, "actual_value": 48},
    {"feature": "savings",       "shap_value": -0.15, "actual_value": "<100"}
  ]
}

Usage (from the Express backend):
  echo '<json>' | python infer.py
"""

import json
import os
import sys

import joblib
import numpy as np
import pandas as pd
import shap

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))

# Must match ALL_FEATURE_COLS order in train.py exactly
ALL_NUMERIC_COLS = [
    "age", "credit_amount", "duration",
    "installment_commitment", "residence_since",
    "existing_credits", "num_dependents",
]
ALL_CATEGORICAL_COLS = [
    "employment", "savings", "purpose", "housing",
    "checking_status", "credit_history",
    "personal_status", "other_parties",
    "property_magnitude", "other_payment_plans",
    "job", "own_telephone", "foreign_worker",
]
ALL_FEATURE_COLS = ALL_NUMERIC_COLS + ALL_CATEGORICAL_COLS

# The 7 fields supplied by the frontend form
FORM_NUMERIC_COLS     = ["age", "credit_amount", "duration"]
FORM_CATEGORICAL_COLS = ["employment", "savings", "purpose", "housing"]


def load_artefacts():
    model = joblib.load(os.path.join(SCRIPT_DIR, "model.pkl"))
    scaler = joblib.load(os.path.join(SCRIPT_DIR, "scaler.pkl"))
    label_encoders = joblib.load(os.path.join(SCRIPT_DIR, "label_encoders.pkl"))
    feature_defaults = joblib.load(os.path.join(SCRIPT_DIR, "feature_defaults.pkl"))
    return model, scaler, label_encoders, feature_defaults


def preprocess_input(raw: dict, scaler, label_encoders, feature_defaults) -> pd.DataFrame:
    """Convert raw 7-field applicant dict -> model-ready 1-row DataFrame (20 features).
    The 13 non-form columns are filled from feature_defaults (training-set medians/modes)."""
    # Start with training-set defaults for all 20 columns
    row = dict(feature_defaults)

    # Override with the 7 form-supplied values
    row["age"]           = float(raw["age"])
    row["credit_amount"] = float(raw["credit_amount"])
    row["duration"]      = float(raw["duration"])
    row["employment"]    = str(raw["employment"])
    row["savings"]       = str(raw["savings"])
    row["purpose"]       = str(raw["purpose"])
    row["housing"]       = str(raw["housing"])

    df = pd.DataFrame([row], columns=ALL_FEATURE_COLS)

    # Encode all 13 categoricals using saved LabelEncoders
    for col in ALL_CATEGORICAL_COLS:
        le = label_encoders[col]
        val = df[col].iloc[0]
        if val in le.classes_:
            df[col] = le.transform(df[col])
        else:
            df[col] = 0  # fallback: most-encoded class

    # Scale all 7 numerics
    df[ALL_NUMERIC_COLS] = scaler.transform(df[ALL_NUMERIC_COLS])

    return df


def get_top_shap(model, df_processed: pd.DataFrame, raw: dict, feature_defaults: dict, n: int = 3) -> list:
    """Return top-n features by |SHAP| as list of dicts.
    actual_value is sourced from the user's form input for form fields,
    or from feature_defaults for the non-form columns."""
    explainer = shap.TreeExplainer(model)
    shap_values = explainer.shap_values(df_processed)

    # shap_values may be 2-D (n_samples x n_features) — take first row
    if isinstance(shap_values, list):
        sv = shap_values[1][0]  # class 1 = "bad"
    else:
        sv = shap_values[0]

    # Merged lookup: form values take priority over defaults
    all_values = {**feature_defaults, **raw}

    indices = np.argsort(np.abs(sv))[::-1][:n]

    result = []
    for i in indices:
        col = ALL_FEATURE_COLS[i]
        result.append({
            "feature":      col,
            "shap_value":   round(float(sv[i]), 4),
            "actual_value": all_values.get(col),
        })
    return result


def main():
    raw_input = sys.stdin.read().strip()
    if not raw_input:
        sys.stderr.write("infer.py: no input received on stdin\n")
        sys.exit(1)

    try:
        raw = json.loads(raw_input)
    except json.JSONDecodeError as exc:
        sys.stderr.write(f"infer.py: invalid JSON — {exc}\n")
        sys.exit(1)

    model, scaler, label_encoders, feature_defaults = load_artefacts()

    df_processed = preprocess_input(raw, scaler, label_encoders, feature_defaults)

    # Predict default probability (class 1 = "bad" / default)
    score = float(model.predict_proba(df_processed)[0][1])

    top_features = get_top_shap(model, df_processed, raw, feature_defaults)

    output = {
        "score": round(score, 4),
        "top_features": top_features,
    }

    sys.stdout.write(json.dumps(output))
    sys.stdout.flush()


if __name__ == "__main__":
    main()
