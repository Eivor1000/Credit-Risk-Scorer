# Explainable Credit Risk Scorer

A full-stack web application that scores loan applicants using an XGBoost model trained on the German Credit dataset, explains the top drivers via SHAP, and generates a plain-English summary using Groq's LLaMA 3.1.

---

## Screenshots

### Low Risk Applicant (score: 0.037)
![Low Risk Assessment](docs/low_risk.png)

### High Risk Applicant (score: 0.872)
![High Risk Assessment](docs/high_risk.png)

---

## Architecture

```
credit-scorer/
├── ml/                     Python ML layer
│   ├── train.py            Download dataset, train XGBoost, save artefacts
│   ├── infer.py            Stdin→preprocess→SHAP→stdout (called by backend)
│   └── requirements.txt
├── backend/                Node.js + Express
│   ├── server.js           Express app entry point
│   ├── routes/predict.js   /predict route — spawns Python, calls Groq
│   ├── .env.example        Environment variable template
│   └── package.json
├── frontend/               React + Vite + Tailwind CSS
│   ├── src/
│   │   ├── App.jsx
│   │   └── components/
│   │       ├── ApplicantForm.jsx
│   │       ├── RiskScore.jsx
│   │       ├── ShapChart.jsx
│   │       └── Explanation.jsx
│   └── package.json
└── README.md
```

---

## Prerequisites

| Tool | Version |
|------|---------|
| Python | 3.9 + |
| Node.js | 18 + |
| npm | 9 + |

---

## 1 · Train the Model

```bash
# Install Python dependencies
cd credit-scorer/ml
pip install -r requirements.txt

# Download the German Credit dataset from OpenML and train XGBoost.
# This saves model.pkl, scaler.pkl, and label_encoders.pkl into ml/
python train.py
```

Expected output:
```
Downloading German Credit dataset from OpenML (data_id=31)…
Class distribution before SMOTE: {0: 700, 1: 300}
Class distribution after  SMOTE: {0: 700, 1: 700}
Training XGBoost model…
Test set results:
              precision    recall  f1-score ...
ROC-AUC: 0.xxxx
Saved → .../ml/model.pkl
Saved → .../ml/scaler.pkl
Saved → .../ml/label_encoders.pkl
Training complete.
```

---

## 2 · Configure Environment Variables

```bash
cd credit-scorer/backend
cp .env.example .env
```

Edit `.env`:

```env
# Get a free key at https://console.groq.com/
GROQ_API_KEY=gsk_xxxxxxxxxxxxxxxxxxxx

# Express port (default 3001)
PORT=3001

# Python executable — use 'python3' or 'py' if 'python' does not resolve
PYTHON_PATH=python
```

---

## 3 · Run the Backend

```bash
cd credit-scorer/backend
npm install
npm start
# Dev mode with auto-reload:
# npm run dev
```

The API will be available at `http://localhost:3001`.

**Endpoint**

```
POST /predict
Content-Type: application/json

{
  "age": 35,
  "credit_amount": 5000,
  "duration": 24,
  "employment": "1<=X<4",
  "savings": "<100",
  "purpose": "car",
  "housing": "own"
}
```

Response:

```json
{
  "score": 0.412,
  "risk_level": "Medium",
  "top_features": [
    { "feature": "credit_amount", "shap_value": 0.31, "actual_value": 5000 },
    { "feature": "savings",       "shap_value": 0.18, "actual_value": "<100" },
    { "feature": "duration",      "shap_value": 0.09, "actual_value": 24 }
  ],
  "explanation": "Your loan assessment resulted in a medium risk score of 0.41. The key contributing factors are a relatively high credit amount, low savings balance, and a moderate loan duration."
}
```

---

## 4 · Run the Frontend

```bash
cd credit-scorer/frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Risk Level Logic

| Score range | Risk Level | Progress bar |
|-------------|-----------|--------------|
| 0.0 – 0.39  | Low       | Green        |
| 0.4 – 0.7   | Medium    | Yellow       |
| 0.71 – 1.0  | High      | Red          |

---

## Employment Field Values

The `employment` field must be one of the exact strings used in training:

| Value | Meaning |
|-------|---------|
| `unemployed` | Unemployed |
| `<1` | Less than 1 year |
| `1<=X<4` | 1 to 4 years |
| `4<=X<7` | 4 to 7 years |
| `>=7` | 7 or more years |

---

## Savings Field Values

| Value | Meaning |
|-------|---------|
| `<100` | Less than 100 DM |
| `100<=X<500` | 100 – 500 DM |
| `500<=X<1000` | 500 – 1,000 DM |
| `>=1000` | 1,000 DM or more |
| `no known savings` | No known savings |

---

## Notes

- The model artefacts (`model.pkl`, `scaler.pkl`, `label_encoders.pkl`) must be present in `ml/` before the backend can serve predictions.
- The backend spawns a new Python process for each prediction request. For high-traffic scenarios, consider wrapping `infer.py` as a persistent FastAPI microservice.
- All API keys are read from `.env` — never commit `.env` to version control.
