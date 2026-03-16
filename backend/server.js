require("dotenv").config();
const express = require("express");
const cors = require("cors");
const predictRouter = require("./routes/predict");

const app = express();
const PORT = process.env.PORT || 3001;

// Allow requests from the Vite dev server
app.use(
  cors({
    origin: ["http://localhost:5173", "http://127.0.0.1:5173"],
    methods: ["POST", "OPTIONS"],
  })
);

app.use(express.json());

app.use("/predict", predictRouter);

// Health-check
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.listen(PORT, () => {
  console.log(`Credit-scorer backend listening on http://localhost:${PORT}`);
});
