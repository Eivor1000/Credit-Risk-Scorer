import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ResponsiveContainer,
} from "recharts";

/**
 * ShapChart
 * ---------
 * Horizontal bar chart showing top-3 SHAP feature attributions.
 * Positive SHAP → increases default risk (red)
 * Negative SHAP → decreases default risk (green)
 *
 * Props:
 *   features: Array<{ feature: string, shap_value: number, actual_value: any }>
 */

const FEATURE_LABELS = {
  age: "Age",
  credit_amount: "Credit Amount",
  duration: "Duration",
  employment: "Employment",
  savings: "Savings",
  purpose: "Purpose",
  housing: "Housing",
};

function friendlyName(col) {
  return FEATURE_LABELS[col] ?? col;
}

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-slate-900 border border-slate-600 rounded-lg p-3 text-xs text-slate-200 shadow-xl">
      <p className="font-semibold mb-1">{friendlyName(d.feature)}</p>
      <p>
        Value:{" "}
        <span className="text-white font-medium">{String(d.actual_value)}</span>
      </p>
      <p>
        SHAP:{" "}
        <span
          className={
            d.shap_value >= 0 ? "text-red-400 font-medium" : "text-emerald-400 font-medium"
          }
        >
          {d.shap_value >= 0 ? "+" : ""}
          {d.shap_value.toFixed(4)}
        </span>
      </p>
      <p className="mt-1 text-slate-400 italic">
        {d.shap_value >= 0
          ? "↑ Increases default risk"
          : "↓ Decreases default risk"}
      </p>
    </div>
  );
}

export default function ShapChart({ features }) {
  // Build chart data with a label combining feature name + actual value
  const data = features.map((f) => ({
    ...f,
    label: `${friendlyName(f.feature)}: ${f.actual_value}`,
    absValue: Math.abs(f.shap_value),
  }));

  return (
    <div className="bg-slate-800 rounded-2xl border border-slate-700 p-5">
      <h3 className="text-sm font-semibold text-slate-300 mb-1">
        Top 3 Decision Factors
      </h3>
      <p className="text-xs text-slate-500 mb-4">
        SHAP values — how much each feature pushed the score up or down.
      </p>

      <ResponsiveContainer width="100%" height={180}>
        <BarChart
          layout="vertical"
          data={data}
          margin={{ top: 0, right: 20, left: 10, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
          <XAxis
            type="number"
            tick={{ fill: "#94a3b8", fontSize: 11 }}
            axisLine={{ stroke: "#475569" }}
            tickLine={false}
            tickFormatter={(v) => v.toFixed(2)}
          />
          <YAxis
            type="category"
            dataKey="label"
            width={160}
            tick={{ fill: "#cbd5e1", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.05)" }} />
          <Bar dataKey="shap_value" radius={[0, 6, 6, 0]}>
            {data.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={entry.shap_value >= 0 ? "#ef4444" : "#10b981"}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      <div className="flex gap-6 mt-3 text-xs text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-red-500 inline-block" />
          Increases risk
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-emerald-500 inline-block" />
          Decreases risk
        </span>
      </div>
    </div>
  );
}
