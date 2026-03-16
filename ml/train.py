"""
train.py
--------
Downloads the German Credit dataset via sklearn fetch_openml (data_id=31),
trains an XGBoost classifier on ALL 20 features (for maximum accuracy), and
saves four artefacts into the ml/ directory:

  - model.pkl             (XGBClassifier trained on all 20 features)
  - scaler.pkl            (StandardScaler fitted on all 7 numeric columns)
  - label_encoders.pkl    (dict {col: LabelEncoder} for all 13 categorical cols)
  - feature_defaults.pkl  (dict {col: default_value} for the 13 non-form features;
                           used by infer.py to fill columns not on the frontend form)

Accuracy improvements over the 7-feature version:
  - Full feature set     : checking_status + credit_history are the two most
                           predictive columns; were previously excluded entirely.
  - scale_pos_weight     : handles class imbalance natively inside XGBoost,
                           cleaner than SMOTE for tree models.
  - Regularised params   : min_child_weight, gamma, reg_alpha, reg_lambda
                           reduce overfitting on this 1,000-sample dataset.
"""

import os
import joblib
import numpy as np
import pandas as pd

from sklearn.datasets import fetch_openml
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.metrics import classification_report, roc_auc_score
from xgboost import XGBClassifier

# ── Feature column definitions ───────────────────────────────────────────────
# All 20 features in the German Credit dataset (savings_status renamed → savings)

# 7 numeric columns (3 are on the frontend form, 4 filled by defaults at inference)
ALL_NUMERIC_COLS = [
    "age", "credit_amount", "duration",          # form fields
    "installment_commitment", "residence_since",  # non-form
    "existing_credits", "num_dependents",         # non-form
]

# 13 categorical columns (4 are on the frontend form, 9 filled by defaults at inference)
ALL_CATEGORICAL_COLS = [
    "employment", "savings", "purpose", "housing",  # form fields
    "checking_status", "credit_history",             # non-form — highest MI features
    "personal_status", "other_parties",              # non-form
    "property_magnitude", "other_payment_plans",     # non-form
    "job", "own_telephone", "foreign_worker",        # non-form
]

ALL_FEATURE_COLS = ALL_NUMERIC_COLS + ALL_CATEGORICAL_COLS  # 20 features total

# 7 fields collected from the frontend form
FORM_NUMERIC_COLS     = ["age", "credit_amount", "duration"]
FORM_CATEGORICAL_COLS = ["employment", "savings", "purpose", "housing"]

# Non-form columns — infer.py fills these from feature_defaults.pkl
NON_FORM_NUMERIC_COLS     = [c for c in ALL_NUMERIC_COLS     if c not in FORM_NUMERIC_COLS]
NON_FORM_CATEGORICAL_COLS = [c for c in ALL_CATEGORICAL_COLS if c not in FORM_CATEGORICAL_COLS]

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))


def load_dataset() -> pd.DataFrame:
    print("Downloading German Credit dataset from OpenML (data_id=31)...")
    dataset = fetch_openml(data_id=31, as_frame=True, parser="auto")
    df = dataset.frame.copy()

    # Align column name with frontend / infer.py expectation
    df = df.rename(columns={"savings_status": "savings"})

    # Target: 'bad' -> 1 (default risk), 'good' -> 0
    df["target"] = (df["class"].astype(str) == "bad").astype(int)
    return df


def compute_feature_defaults(df_raw: pd.DataFrame) -> dict:
    """Median/mode of the 13 non-form columns, saved raw (before encoding/scaling).
    infer.py loads these to fill columns not provided by the 7-field form."""
    defaults = {}
    for col in NON_FORM_NUMERIC_COLS:
        defaults[col] = float(df_raw[col].median())
    for col in NON_FORM_CATEGORICAL_COLS:
        defaults[col] = str(df_raw[col].mode()[0])
    return defaults


def preprocess(df: pd.DataFrame):
    X_raw = df[ALL_FEATURE_COLS].copy()
    y     = df["target"].copy()

    # Compute defaults BEFORE encoding/scaling so raw string/float values are stored
    feature_defaults = compute_feature_defaults(X_raw)

    # ── Encode all 13 categoricals ────────────────────────────────────────────
    label_encoders: dict[str, LabelEncoder] = {}
    for col in ALL_CATEGORICAL_COLS:
        le = LabelEncoder()
        X_raw[col] = le.fit_transform(X_raw[col].astype(str))
        label_encoders[col] = le

    # ── Scale all 7 numerics ──────────────────────────────────────────────────
    scaler = StandardScaler()
    X_raw[ALL_NUMERIC_COLS] = scaler.fit_transform(X_raw[ALL_NUMERIC_COLS])

    return X_raw, y, scaler, label_encoders, feature_defaults


def train(X_train: pd.DataFrame, y_train: pd.Series) -> XGBClassifier:
    # Compute class weight ratio so XGBoost up-weights the minority (bad) class
    neg = int((y_train == 0).sum())
    pos = int((y_train == 1).sum())
    spw = round(neg / pos, 3)
    print(f"  scale_pos_weight = {spw}  (good={neg}, bad={pos})")

    model = XGBClassifier(
        n_estimators=600,
        max_depth=5,
        learning_rate=0.025,
        subsample=0.8,
        colsample_bytree=0.7,
        min_child_weight=3,    # avoids splits on tiny leaf nodes
        gamma=0.15,            # minimum loss reduction to make a split
        reg_alpha=0.1,         # L1 regularisation
        reg_lambda=1.5,        # L2 regularisation
        scale_pos_weight=spw,  # handles class imbalance natively
        eval_metric="auc",
        random_state=42,
    )
    model.fit(X_train, y_train)
    return model


def main():
    df = load_dataset()

    X, y, scaler, label_encoders, feature_defaults = preprocess(df)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    print(f"Training samples : {len(X_train)}  "
          f"(good={int((y_train==0).sum())}, bad={int((y_train==1).sum())})")
    print(f"Test     samples : {len(X_test)}\n")

    print("Training XGBoost model on all 20 features...")
    model = train(X_train, y_train)

    # ── Evaluation ────────────────────────────────────────────────────────────
    y_pred = model.predict(X_test)
    y_prob = model.predict_proba(X_test)[:, 1]
    print("\nTest set results:")
    print(classification_report(y_test, y_pred, target_names=["good", "bad"]))
    print(f"ROC-AUC: {roc_auc_score(y_test, y_prob):.4f}")

    # ── Persist artefacts ─────────────────────────────────────────────────────
    artefacts = {
        "model":            (model,            "model.pkl"),
        "scaler":           (scaler,           "scaler.pkl"),
        "label_encoders":   (label_encoders,   "label_encoders.pkl"),
        "feature_defaults": (feature_defaults, "feature_defaults.pkl"),
    }
    for name, (obj, fname) in artefacts.items():
        path = os.path.join(SCRIPT_DIR, fname)
        joblib.dump(obj, path)
        print(f"Saved {name:20s} -> {path}")

    print("\nTraining complete.")


if __name__ == "__main__":
    main()
