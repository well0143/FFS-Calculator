"use client";

import { useState } from "react";
import { calculateFFS, FFSInputs, FFSResults } from "@/lib/ffs-calculations";

const defaultInputs: FFSInputs = {
  outsideDiameter: 600,
  nominalThickness: 12,
  measuredThickness: 9.5,
  corrosionAllowance: 1.5,
  designPressure: 1.5,
  designTemperature: 150,
  allowableStress: 138,
  jointEfficiency: 1.0,
  corrosionRate: 0.3,
  inspectionDate: new Date().toISOString().split("T")[0],
  nextInspectionDate: new Date(Date.now() + 5 * 365.25 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
};

interface InputFieldProps {
  label: string;
  unit: string;
  value: number | string;
  name: keyof FFSInputs;
  type?: string;
  min?: number;
  max?: number;
  step?: number;
  hint?: string;
  onChange: (name: keyof FFSInputs, value: string) => void;
}

function InputField({ label, unit, value, name, type = "number", min, max, step, hint, onChange }: InputFieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium text-gray-300">
        {label} {unit && <span className="text-gray-500 font-normal">({unit})</span>}
      </label>
      {hint && <p className="text-xs text-gray-500">{hint}</p>}
      <input
        type={type}
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(name, e.target.value)}
        className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
      />
    </div>
  );
}

function ResultRow({ label, value, unit, highlight }: { label: string; value: string; unit?: string; highlight?: "pass" | "fail" | "warn" | null }) {
  const highlightClass =
    highlight === "pass" ? "text-green-400" :
    highlight === "fail" ? "text-red-400" :
    highlight === "warn" ? "text-yellow-400" :
    "text-white";

  return (
    <div className="flex justify-between items-center py-2 border-b border-gray-800">
      <span className="text-sm text-gray-400">{label}</span>
      <span className={`text-sm font-mono font-semibold ${highlightClass}`}>
        {value} {unit && <span className="text-gray-500 font-normal">{unit}</span>}
      </span>
    </div>
  );
}

export default function FFSCalculator() {
  const [inputs, setInputs] = useState<FFSInputs>(defaultInputs);
  const [results, setResults] = useState<FFSResults | null>(null);

  function handleChange(name: keyof FFSInputs, value: string) {
    setInputs((prev) => ({
      ...prev,
      [name]: name === "inspectionDate" || name === "nextInspectionDate" ? value : parseFloat(value) || 0,
    }));
  }

  function handleCalculate() {
    const result = calculateFFS(inputs);
    setResults(result);
  }

  function handleReset() {
    setInputs(defaultInputs);
    setResults(null);
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-1 h-8 bg-blue-500 rounded" />
          <h1 className="text-2xl font-bold text-white">Fitness for Service Calculator</h1>
        </div>
        <p className="text-gray-400 text-sm ml-4">
          API 579-1 / ASME FFS-1 — Part 4 General Metal Loss — Level 1 Assessment
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input Panel */}
        <div className="space-y-6">

          {/* Vessel Geometry */}
          <div className="bg-gray-900 rounded-xl p-5 border border-gray-800">
            <h2 className="text-sm font-semibold text-blue-400 uppercase tracking-wider mb-4">Vessel Geometry</h2>
            <div className="grid grid-cols-2 gap-4">
              <InputField label="Outside Diameter" unit="mm" name="outsideDiameter" value={inputs.outsideDiameter} min={0} step={1} onChange={handleChange} />
              <InputField label="Nominal Thickness" unit="mm" name="nominalThickness" value={inputs.nominalThickness} min={0} step={0.1} onChange={handleChange} />
              <InputField label="Measured Thickness" unit="mm" name="measuredThickness" value={inputs.measuredThickness} min={0} step={0.1} hint="Min reading from UT survey" onChange={handleChange} />
              <InputField label="Corrosion Allowance" unit="mm" name="corrosionAllowance" value={inputs.corrosionAllowance} min={0} step={0.1} onChange={handleChange} />
            </div>
          </div>

          {/* Operating Conditions */}
          <div className="bg-gray-900 rounded-xl p-5 border border-gray-800">
            <h2 className="text-sm font-semibold text-blue-400 uppercase tracking-wider mb-4">Operating Conditions</h2>
            <div className="grid grid-cols-2 gap-4">
              <InputField label="Design Pressure" unit="MPa" name="designPressure" value={inputs.designPressure} min={0} step={0.01} onChange={handleChange} />
              <InputField label="Design Temperature" unit="°C" name="designTemperature" value={inputs.designTemperature} step={1} onChange={handleChange} />
            </div>
          </div>

          {/* Material */}
          <div className="bg-gray-900 rounded-xl p-5 border border-gray-800">
            <h2 className="text-sm font-semibold text-blue-400 uppercase tracking-wider mb-4">Material & Joint</h2>
            <div className="grid grid-cols-2 gap-4">
              <InputField label="Allowable Stress" unit="MPa" name="allowableStress" value={inputs.allowableStress} min={0} step={0.5} hint="From ASME code tables at design temp" onChange={handleChange} />
              <InputField label="Joint Efficiency" unit="E" name="jointEfficiency" value={inputs.jointEfficiency} min={0} max={1} step={0.05} hint="1.0 = fully radiographed" onChange={handleChange} />
            </div>
          </div>

          {/* Corrosion & Inspection */}
          <div className="bg-gray-900 rounded-xl p-5 border border-gray-800">
            <h2 className="text-sm font-semibold text-blue-400 uppercase tracking-wider mb-4">Corrosion & Inspection</h2>
            <div className="grid grid-cols-1 gap-4">
              <InputField label="Corrosion Rate" unit="mm/year" name="corrosionRate" value={inputs.corrosionRate} min={0} step={0.01} hint="Long-term average corrosion rate" onChange={handleChange} />
              <div className="grid grid-cols-2 gap-4">
                <InputField label="Inspection Date" unit="" type="date" name="inspectionDate" value={inputs.inspectionDate} onChange={handleChange} />
                <InputField label="Next Inspection Date" unit="" type="date" name="nextInspectionDate" value={inputs.nextInspectionDate} onChange={handleChange} />
              </div>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex gap-3">
            <button
              onClick={handleCalculate}
              className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-semibold py-3 px-6 rounded-xl transition-colors"
            >
              Run Assessment
            </button>
            <button
              onClick={handleReset}
              className="bg-gray-800 hover:bg-gray-700 text-gray-300 font-semibold py-3 px-6 rounded-xl transition-colors"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Results Panel */}
        <div className="space-y-6">
          {!results ? (
            <div className="bg-gray-900 rounded-xl p-8 border border-gray-800 flex flex-col items-center justify-center text-center h-64">
              <div className="text-4xl mb-3">⚙️</div>
              <p className="text-gray-400 text-sm">Enter vessel parameters and click <strong className="text-white">Run Assessment</strong> to calculate.</p>
            </div>
          ) : (
            <>
              {/* Pass / Fail Banner */}
              <div className={`rounded-xl p-5 border ${results.pass ? "bg-green-950 border-green-800" : "bg-red-950 border-red-800"}`}>
                <div className="flex items-center gap-3">
                  <div className={`text-3xl`}>{results.pass ? "✅" : "❌"}</div>
                  <div>
                    <p className={`text-lg font-bold ${results.pass ? "text-green-400" : "text-red-400"}`}>
                      {results.pass ? "PASS — Acceptable for continued service" : "FAIL — Does not meet Level 1 criteria"}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">API 579-1 / ASME FFS-1 Part 4 Level 1 General Metal Loss</p>
                  </div>
                </div>
                {results.failureReasons.length > 0 && (
                  <ul className="mt-3 space-y-1">
                    {results.failureReasons.map((reason, i) => (
                      <li key={i} className="text-red-300 text-xs">• {reason}</li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Thickness Results */}
              <div className="bg-gray-900 rounded-xl p-5 border border-gray-800">
                <h2 className="text-sm font-semibold text-blue-400 uppercase tracking-wider mb-3">Thickness Assessment</h2>
                <ResultRow label="Min Required Thickness (tmin)" value={results.tmin.toFixed(3)} unit="mm" />
                <ResultRow label="Projected Future Corrosion Loss" value={results.futureCorrosion.toFixed(3)} unit="mm" />
                <ResultRow
                  label="Remaining Thickness at Next Inspection (trd)"
                  value={results.trd.toFixed(3)}
                  unit="mm"
                  highlight={results.trd >= results.tmin ? "pass" : "fail"}
                />
              </div>

              {/* RSF Results */}
              <div className="bg-gray-900 rounded-xl p-5 border border-gray-800">
                <h2 className="text-sm font-semibold text-blue-400 uppercase tracking-wider mb-3">Remaining Strength Factor</h2>
                <ResultRow label="Allowable RSF (RSFa)" value={results.rsfAllowable.toFixed(2)} />
                <ResultRow
                  label="Calculated RSF"
                  value={results.rsf.toFixed(3)}
                  highlight={results.rsf >= results.rsfAllowable ? "pass" : "fail"}
                />
              </div>

              {/* MAWP Results */}
              <div className="bg-gray-900 rounded-xl p-5 border border-gray-800">
                <h2 className="text-sm font-semibold text-blue-400 uppercase tracking-wider mb-3">Maximum Allowable Working Pressure</h2>
                <ResultRow label="MAWP (current measured thickness)" value={results.mawpActual.toFixed(3)} unit="MPa" />
                <ResultRow
                  label="MAWP at Next Inspection"
                  value={results.mawpRemaining.toFixed(3)}
                  unit="MPa"
                  highlight={results.mawpRemaining >= inputs.designPressure ? "pass" : "fail"}
                />
                <ResultRow label="Design Pressure" value={inputs.designPressure.toFixed(3)} unit="MPa" />
              </div>

              {/* Remaining Life */}
              <div className="bg-gray-900 rounded-xl p-5 border border-gray-800">
                <h2 className="text-sm font-semibold text-blue-400 uppercase tracking-wider mb-3">Remaining Life</h2>
                <ResultRow
                  label="Estimated Remaining Life"
                  value={results.remainingLife >= 999 ? ">" + 99 : results.remainingLife.toFixed(1)}
                  unit="years"
                  highlight={results.remainingLife >= 5 ? "pass" : results.remainingLife > 0 ? "warn" : "fail"}
                />
              </div>

              {/* Warnings */}
              {results.warnings.length > 0 && (
                <div className="bg-yellow-950 rounded-xl p-5 border border-yellow-800">
                  <h2 className="text-sm font-semibold text-yellow-400 uppercase tracking-wider mb-3">Warnings</h2>
                  <ul className="space-y-2">
                    {results.warnings.map((w, i) => (
                      <li key={i} className="text-yellow-300 text-xs">⚠ {w}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Disclaimer */}
              <p className="text-xs text-gray-600 text-center">
                For informational purposes only. Results must be verified by a qualified engineer before any operational decision.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
