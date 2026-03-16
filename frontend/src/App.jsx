import { useState } from "react";
import ApplicantForm from "./components/ApplicantForm";
import RiskScore from "./components/RiskScore";
import ShapChart from "./components/ShapChart";
import Explanation from "./components/Explanation";

const API_URL = "http://localhost:3001/predict";

export default function App() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(formData) {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Server returned an error.");
      }

      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 text-white">
      {/* Header */}
      <header className="border-b border-slate-700 px-6 py-5">
        <div className="max-w-5xl mx-auto flex items-center gap-3">
          <span className="text-3xl">💳</span>
          <div>
            <h1 className="text-xl font-bold tracking-tight">
              Explainable Credit Risk Scorer
            </h1>
            <p className="text-sm text-slate-400">
              Powered by XGBoost · SHAP · LLaMA 3
            </p>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-2 gap-10">
        {/* Left: form */}
        <section>
          <h2 className="text-lg font-semibold mb-5 text-slate-200">
            Applicant Details
          </h2>
          <ApplicantForm onSubmit={handleSubmit} loading={loading} />
        </section>

        {/* Right: results */}
        <section className="flex flex-col gap-6">
          <h2 className="text-lg font-semibold text-slate-200">
            Risk Assessment
          </h2>

          {!result && !loading && !error && (
            <div className="flex flex-col items-center justify-center h-64 rounded-xl border border-dashed border-slate-600 text-slate-500 text-sm">
              <span className="text-4xl mb-3">📊</span>
              Submit the form to see the risk analysis.
            </div>
          )}

          {loading && (
            <div className="flex flex-col items-center justify-center h-64 gap-4 text-slate-400 text-sm">
              <svg
                className="animate-spin h-10 w-10 text-indigo-400"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v8H4z"
                />
              </svg>
              Analysing applicant…
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-red-900/40 border border-red-600 p-4 text-red-300 text-sm">
              <strong>Error:</strong> {error}
            </div>
          )}

          {result && (
            <>
              <RiskScore score={result.score} riskLevel={result.risk_level} />
              <ShapChart features={result.top_features} />
              <Explanation text={result.explanation} />
            </>
          )}
        </section>
      </main>
    </div>
  );
}
