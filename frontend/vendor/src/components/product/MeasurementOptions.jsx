import { useState } from "react";

const GROUPS = {
  "Shoe sizes": ["36", "37", "38", "39", "40", "41", "42", "43", "44", "45"],
  "Volume (liquids)": ["50 ml", "100 ml", "250 ml", "500 ml", "750 ml", "1 L", "2 L", "5 L"],
  Weight: ["50 g", "100 g", "250 g", "500 g", "750 g", "1 kg", "2 kg", "5 kg"],
};
const PRESETS = Object.values(GROUPS).flat();

export default function MeasurementOptions({ selected, onToggle, disabled = false }) {
  const [amount, setAmount] = useState("");
  const [unit, setUnit] = useState("ml");
  const [error, setError] = useState("");
  const custom = selected.filter((value) => /^\d+(\.\d+)? (ml|L|g|kg)$/.test(value) && !PRESETS.includes(value));

  const addMeasurement = () => {
    const value = Number(amount);
    if (!amount.trim() || !Number.isFinite(value) || value <= 0) {
      setError("Enter an amount greater than zero.");
      return;
    }
    const measurement = `${value} ${unit}`;
    if (!selected.includes(measurement)) onToggle(measurement);
    setAmount("");
    setError("");
  };

  return (
    <fieldset disabled={disabled} className="space-y-3 rounded-xl border border-[var(--border)] p-4 disabled:opacity-60">
      <legend className="px-1 text-sm font-medium text-[var(--text-primary)]">Weight / Volume (optional)</legend>
      {Object.entries(GROUPS).map(([label, values]) => (
        <div key={label}>
          <p className="mb-2 text-xs font-medium text-[var(--text-secondary)]">{label}</p>
          <div className="flex flex-wrap gap-2">
            {values.map((value) => (
              <label key={value} className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border)] px-2.5 py-2 text-sm text-[var(--text-primary)]">
                <input type="checkbox" checked={selected.includes(value)} onChange={() => onToggle(value)} className="accent-[var(--color-primary)]" />
                {value}
              </label>
            ))}
          </div>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          inputMode="decimal"
          aria-label="Custom weight or volume"
          placeholder="Custom amount, e.g. 350"
          value={amount}
          onChange={(event) => { setAmount(event.target.value); setError(""); }}
          onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addMeasurement(); } }}
          className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--bg-main)] px-3 py-2 text-sm"
        />
        <select aria-label="Measurement unit" value={unit} onChange={(event) => setUnit(event.target.value)} className="rounded-lg border border-[var(--border)] bg-[var(--bg-main)] px-2 py-2 text-sm">
          {["ml", "L", "g", "kg"].map((value) => <option key={value} value={value}>{value}</option>)}
        </select>
        <button type="button" onClick={addMeasurement} className="rounded-lg bg-[var(--color-primary)] px-3 py-2 text-sm font-semibold text-white">Add</button>
      </div>
      {error && <p role="alert" className="text-xs text-red-500">{error}</p>}
      {custom.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {custom.map((value) => (
            <button key={value} type="button" onClick={() => onToggle(value)} aria-label={`Remove ${value}`} className="rounded-lg border border-[var(--color-primary)] px-3 py-2 text-sm text-[var(--color-primary)]">{value} ×</button>
          ))}
        </div>
      )}
      <p className="text-xs text-[var(--text-secondary)]">Select the pack sizes customers can choose, or add a custom amount.</p>
    </fieldset>
  );
}
