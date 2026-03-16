import { useState } from "react";

// Dropdown options map to exact dataset strings used during model training
const EMPLOYMENT_OPTIONS = [
  { value: "unemployed", label: "Unemployed" },
  { value: "<1", label: "Less than 1 year" },
  { value: "1<=X<4", label: "1 to 4 years" },
  { value: "4<=X<7", label: "4 to 7 years" },
  { value: ">=7", label: "7 or more years" },
];

const SAVINGS_OPTIONS = [
  { value: "<100", label: "Less than 100 DM" },
  { value: "100<=X<500", label: "100 – 500 DM" },
  { value: "500<=X<1000", label: "500 – 1,000 DM" },
  { value: ">=1000", label: "1,000 DM or more" },
  { value: "no known savings", label: "No known savings" },
];

const PURPOSE_OPTIONS = [
  { value: "car", label: "Car" },
  { value: "furniture/equipment", label: "Furniture / Equipment" },
  { value: "radio/TV", label: "Radio / TV" },
  { value: "domestic appliance", label: "Domestic Appliance" },
  { value: "repairs", label: "Repairs" },
  { value: "education", label: "Education" },
  { value: "business", label: "Business" },
  { value: "vacation/others", label: "Vacation / Others" },
];

const HOUSING_OPTIONS = [
  { value: "own", label: "Own" },
  { value: "free", label: "Free / Provided" },
  { value: "rent", label: "Renting" },
];

const INITIAL_STATE = {
  age: "",
  credit_amount: "",
  duration: "",
  employment: "",
  savings: "",
  purpose: "",
  housing: "",
};

function FieldError({ msg }) {
  if (!msg) return null;
  return <p className="mt-1 text-xs text-red-400">{msg}</p>;
}

function Label({ children, required }) {
  return (
    <label className="block text-sm font-medium text-slate-300 mb-1">
      {children}
      {required && <span className="text-red-400 ml-1">*</span>}
    </label>
  );
}

const inputCls =
  "w-full rounded-lg bg-slate-700 border border-slate-600 text-white px-3 py-2 text-sm " +
  "focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent " +
  "placeholder-slate-500";

export default function ApplicantForm({ onSubmit, loading }) {
  const [form, setForm] = useState(INITIAL_STATE);
  const [errors, setErrors] = useState({});

  function validate(data) {
    const errs = {};

    const age = Number(data.age);
    if (!data.age) {
      errs.age = "Age is required.";
    } else if (!Number.isFinite(age) || age < 18 || age > 120) {
      errs.age = "Enter a valid age between 18 and 120.";
    }

    const amt = Number(data.credit_amount);
    if (!data.credit_amount) {
      errs.credit_amount = "Credit amount is required.";
    } else if (!Number.isFinite(amt) || amt <= 0) {
      errs.credit_amount = "Credit amount must be a positive number.";
    }

    const dur = Number(data.duration);
    if (!data.duration) {
      errs.duration = "Duration is required.";
    } else if (!Number.isFinite(dur) || dur < 1 || dur > 720) {
      errs.duration = "Duration must be between 1 and 720 months.";
    }

    if (!data.employment) errs.employment = "Employment status is required.";
    if (!data.savings) errs.savings = "Savings status is required.";
    if (!data.purpose) errs.purpose = "Loan purpose is required.";
    if (!data.housing) errs.housing = "Housing status is required.";

    return errs;
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    // Clear error on change
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    const errs = validate(form);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    onSubmit({
      age: Number(form.age),
      credit_amount: Number(form.credit_amount),
      duration: Number(form.duration),
      employment: form.employment,
      savings: form.savings,
      purpose: form.purpose,
      housing: form.housing,
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-4 bg-slate-800 rounded-2xl p-6 border border-slate-700"
    >
      {/* Age */}
      <div>
        <Label required>Age (years)</Label>
        <input
          type="number"
          name="age"
          value={form.age}
          onChange={handleChange}
          min={18}
          max={120}
          placeholder="e.g. 35"
          className={inputCls}
        />
        <FieldError msg={errors.age} />
      </div>

      {/* Credit Amount */}
      <div>
        <Label required>Credit Amount (DM)</Label>
        <input
          type="number"
          name="credit_amount"
          value={form.credit_amount}
          onChange={handleChange}
          min={1}
          placeholder="e.g. 5000"
          className={inputCls}
        />
        <FieldError msg={errors.credit_amount} />
      </div>

      {/* Duration */}
      <div>
        <Label required>Duration (months)</Label>
        <input
          type="number"
          name="duration"
          value={form.duration}
          onChange={handleChange}
          min={1}
          max={720}
          placeholder="e.g. 24"
          className={inputCls}
        />
        <FieldError msg={errors.duration} />
      </div>

      {/* Employment */}
      <div>
        <Label required>Employment Status</Label>
        <select
          name="employment"
          value={form.employment}
          onChange={handleChange}
          className={inputCls}
        >
          <option value="">Select…</option>
          {EMPLOYMENT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <FieldError msg={errors.employment} />
      </div>

      {/* Savings */}
      <div>
        <Label required>Savings Account Balance</Label>
        <select
          name="savings"
          value={form.savings}
          onChange={handleChange}
          className={inputCls}
        >
          <option value="">Select…</option>
          {SAVINGS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <FieldError msg={errors.savings} />
      </div>

      {/* Purpose */}
      <div>
        <Label required>Loan Purpose</Label>
        <select
          name="purpose"
          value={form.purpose}
          onChange={handleChange}
          className={inputCls}
        >
          <option value="">Select…</option>
          {PURPOSE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <FieldError msg={errors.purpose} />
      </div>

      {/* Housing */}
      <div>
        <Label required>Housing Status</Label>
        <select
          name="housing"
          value={form.housing}
          onChange={handleChange}
          className={inputCls}
        >
          <option value="">Select…</option>
          {HOUSING_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <FieldError msg={errors.housing} />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="mt-2 w-full rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-900
                   disabled:cursor-not-allowed text-white font-semibold py-2.5 text-sm
                   transition-colors duration-150"
      >
        {loading ? "Analysing…" : "Assess Credit Risk"}
      </button>
    </form>
  );
}
