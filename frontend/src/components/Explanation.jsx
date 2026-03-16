/**
 * Explanation
 * -----------
 * Renders the plain-English Groq LLaMA-3 explanation in a styled card.
 */
export default function Explanation({ text }) {
  return (
    <div className="bg-indigo-950/60 rounded-2xl border border-indigo-700/60 p-5">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-lg">🤖</span>
        <h3 className="text-sm font-semibold text-indigo-300">
          AI Explanation
        </h3>
        <span className="ml-auto text-xs text-indigo-500 bg-indigo-900/40 px-2 py-0.5 rounded-full border border-indigo-700/40">
          LLaMA 3 · Groq
        </span>
      </div>

      <p className="text-sm text-slate-200 leading-relaxed">{text}</p>
    </div>
  );
}
