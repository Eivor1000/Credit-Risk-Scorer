/**
 * RiskScore
 * ---------
 * Displays:
 *  - A color-coded progress bar (green < 0.4, yellow 0.4–0.7, red > 0.7)
 *  - The numeric score
 *  - A risk level badge (Low / Medium / High)
 */
export default function RiskScore({ score, riskLevel }) {
  const pct = Math.round(score * 100);

  let barColor, badgeBg, badgeText;
  if (score < 0.4) {
    barColor = "bg-emerald-500";
    badgeBg = "bg-emerald-900/60 border-emerald-500";
    badgeText = "text-emerald-300";
  } else if (score <= 0.7) {
    barColor = "bg-yellow-400";
    badgeBg = "bg-yellow-900/60 border-yellow-500";
    badgeText = "text-yellow-300";
  } else {
    barColor = "bg-red-500";
    badgeBg = "bg-red-900/60 border-red-500";
    badgeText = "text-red-300";
  }

  return (
    <div className="bg-slate-800 rounded-2xl border border-slate-700 p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-medium text-slate-400">Default Risk Score</span>
        <span
          className={`text-xs font-bold px-3 py-1 rounded-full border ${badgeBg} ${badgeText}`}
        >
          {riskLevel} Risk
        </span>
      </div>

      {/* Score number */}
      <p className="text-4xl font-extrabold tabular-nums mb-4">
        {score.toFixed(3)}
        <span className="text-base font-normal text-slate-400 ml-2">/ 1.000</span>
      </p>

      {/* Progress bar */}
      <div className="w-full bg-slate-700 rounded-full h-4 overflow-hidden">
        <div
          className={`h-4 rounded-full transition-all duration-700 ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Axis labels */}
      <div className="flex justify-between text-xs text-slate-500 mt-1">
        <span>0 — Low risk</span>
        <span>1 — High risk</span>
      </div>

      {/* Legend */}
      <div className="flex gap-4 mt-4 text-xs text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
          Low (&lt;0.4)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-yellow-400 inline-block" />
          Medium (0.4–0.7)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block" />
          High (&gt;0.7)
        </span>
      </div>
    </div>
  );
}
