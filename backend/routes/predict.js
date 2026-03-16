const { spawn } = require("child_process");
const path = require("path");
const express = require("express");
const Groq = require("groq-sdk");

const router = express.Router();

// Initialise Groq client (reads GROQ_API_KEY from process.env via dotenv)
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// Absolute path to the Python inference script
const INFER_SCRIPT = path.resolve(__dirname, "../../ml/infer.py");
const PYTHON_PATH = process.env.PYTHON_PATH || "python";

/**
 * Determine risk level from probability score.
 * @param {number} score  0–1 default probability
 * @returns {"Low"|"Medium"|"High"}
 */
function getRiskLevel(score) {
  if (score < 0.4) return "Low";
  if (score <= 0.7) return "Medium";
  return "High";
}

/**
 * Spawn the Python infer.py, pipe applicant JSON to stdin, collect stdout.
 * @param {object} applicant  raw applicant fields
 * @returns {Promise<{score: number, top_features: Array}>}
 */
function runPythonInference(applicant) {
  return new Promise((resolve, reject) => {
    const child = spawn(PYTHON_PATH, [INFER_SCRIPT], {
      stdio: ["pipe", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    child.on("close", (code) => {
      if (code !== 0) {
        return reject(
          new Error(
            `Python inference failed (exit ${code}):\n${stderr}`
          )
        );
      }
      try {
        const result = JSON.parse(stdout.trim());
        resolve(result);
      } catch (err) {
        reject(
          new Error(
            `Failed to parse Python output as JSON.\nRaw output: ${stdout}\nStderr: ${stderr}`
          )
        );
      }
    });

    child.on("error", (err) => {
      reject(new Error(`Failed to spawn Python process: ${err.message}`));
    });

    // Write applicant data to Python's stdin then close the stream
    child.stdin.write(JSON.stringify(applicant));
    child.stdin.end();
  });
}

/**
 * Call Groq LLaMA-3 to generate a plain-English explanation.
 * @param {number} score
 * @param {Array}  topFeatures  [{feature, shap_value, actual_value}, …]
 * @returns {Promise<string>}
 */
async function getGroqExplanation(score, topFeatures) {
  const [f1, f2, f3] = topFeatures;

  const prompt = `A loan applicant has been assessed. Their default risk score is ${score.toFixed(2)}. \
The top factors driving this decision are: ${f1.feature}: ${f1.actual_value}, \
${f2.feature}: ${f2.actual_value}, ${f3.feature}: ${f3.actual_value}. \
Write a 2-sentence plain-English explanation suitable for the applicant. Be specific about the factors.`;

  const chat = await groq.chat.completions.create({
    model: "llama-3.1-8b-instant",
    messages: [{ role: "user", content: prompt }],
    temperature: 0.4,
    max_tokens: 200,
  });

  return chat.choices[0]?.message?.content?.trim() ?? "No explanation available.";
}

// ── POST /predict ─────────────────────────────────────────────────────────────
router.post("/", async (req, res) => {
  const { age, credit_amount, duration, employment, savings, purpose, housing } =
    req.body;

  // Basic server-side validation
  if (
    age == null ||
    credit_amount == null ||
    duration == null ||
    !employment ||
    !savings ||
    !purpose ||
    !housing
  ) {
    return res.status(400).json({ error: "All applicant fields are required." });
  }

  const applicant = {
    age: Number(age),
    credit_amount: Number(credit_amount),
    duration: Number(duration),
    employment: String(employment),
    savings: String(savings),
    purpose: String(purpose),
    housing: String(housing),
  };

  try {
    // Run ML inference
    const { score, top_features } = await runPythonInference(applicant);

    const risk_level = getRiskLevel(score);

    // Call Groq for explanation
    const explanation = await getGroqExplanation(score, top_features);

    return res.json({
      score,
      risk_level,
      top_features,
      explanation,
    });
  } catch (err) {
    console.error("Prediction error:", err);
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
