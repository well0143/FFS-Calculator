export interface FFSInputs {
  // Vessel geometry
  outsideDiameter: number;    // mm
  nominalThickness: number;   // mm
  measuredThickness: number;  // mm
  corrosionAllowance: number; // mm

  // Operating conditions
  designPressure: number;     // MPa
  designTemperature: number;  // °C

  // Material
  allowableStress: number;    // MPa (from ASME code tables)
  jointEfficiency: number;    // E (0.0 to 1.0)

  // Corrosion rate
  corrosionRate: number;      // mm/year
  inspectionDate: string;     // ISO date string
  nextInspectionDate: string; // ISO date string
}

export interface FFSResults {
  // Thickness calculations
  tmin: number;               // Minimum required thickness (mm)
  trd: number;                // Remaining thickness (mm) = measured - future corrosion
  futureCorrosion: number;    // Corrosion loss by next inspection (mm)

  // Remaining Strength Factor
  rsf: number;                // Calculated RSF
  rsfAllowable: number;       // RSFa = 0.9 per API 579

  // MAWP
  mawpActual: number;         // MAWP based on measured thickness (MPa)
  mawpRemaining: number;      // MAWP at next inspection date (MPa)

  // Remaining life
  remainingLife: number;      // Years until tmin is reached

  // Assessment
  pass: boolean;
  failureReasons: string[];
  warnings: string[];
}

export function calculateFFS(inputs: FFSInputs): FFSResults {
  const {
    outsideDiameter,
    nominalThickness,
    measuredThickness,
    corrosionAllowance,
    designPressure,
    allowableStress,
    jointEfficiency,
    corrosionRate,
    inspectionDate,
    nextInspectionDate,
  } = inputs;

  const RSFa = 0.9; // API 579 Level 1 allowable RSF

  // Inside radius for pressure calculations
  const insideRadius = (outsideDiameter / 2) - nominalThickness;

  // Minimum required thickness per ASME PCC / API 579 Part 4
  // tmin = (P * R) / (S * E - 0.6 * P)
  const tmin = (designPressure * insideRadius) / (allowableStress * jointEfficiency - 0.6 * designPressure);

  // Years between inspection and next inspection
  const inspDate = new Date(inspectionDate);
  const nextDate = new Date(nextInspectionDate);
  const yearsToNextInspection = Math.max(0, (nextDate.getTime() - inspDate.getTime()) / (1000 * 60 * 60 * 24 * 365.25));

  // Future corrosion loss by next inspection
  const futureCorrosion = corrosionRate * yearsToNextInspection;

  // Remaining thickness at next inspection
  const trd = measuredThickness - futureCorrosion;

  // RSF = trd / tmin (simplified Level 1 general metal loss per API 579 Part 4)
  const rsf = trd / tmin;

  // MAWP based on current measured thickness
  // MAWP = (S * E * t_measured) / (R + 0.6 * t_measured)
  const mawpActual = (allowableStress * jointEfficiency * measuredThickness) / (insideRadius + 0.6 * measuredThickness);

  // MAWP at next inspection (using trd)
  const mawpRemaining = trd > 0
    ? (allowableStress * jointEfficiency * trd) / (insideRadius + 0.6 * trd)
    : 0;

  // Remaining life = (measured thickness - tmin - corrosion allowance) / corrosion rate
  const remainingLife = corrosionRate > 0
    ? (measuredThickness - tmin - corrosionAllowance) / corrosionRate
    : Infinity;

  // Assessment
  const failureReasons: string[] = [];
  const warnings: string[] = [];

  if (rsf < RSFa) {
    failureReasons.push(`RSF (${rsf.toFixed(3)}) is below allowable RSFa (${RSFa}) — vessel does not meet Level 1 criteria`);
  }

  if (trd < tmin) {
    failureReasons.push(`Remaining thickness at next inspection (${trd.toFixed(2)} mm) will be less than tmin (${tmin.toFixed(2)} mm)`);
  }

  if (mawpRemaining < designPressure) {
    failureReasons.push(`MAWP at next inspection (${mawpRemaining.toFixed(2)} MPa) will fall below design pressure (${designPressure.toFixed(2)} MPa)`);
  }

  if (remainingLife < 5 && remainingLife > 0) {
    warnings.push(`Remaining life is less than 5 years (${remainingLife.toFixed(1)} years) — consider advanced inspection or remediation`);
  }

  if (measuredThickness < nominalThickness * 0.875) {
    warnings.push(`Measured thickness is below mill tolerance threshold (87.5% of nominal)`);
  }

  if (futureCorrosion > measuredThickness * 0.1) {
    warnings.push(`Projected corrosion loss to next inspection is >10% of current measured thickness`);
  }

  return {
    tmin: Math.round(tmin * 1000) / 1000,
    trd: Math.round(trd * 1000) / 1000,
    futureCorrosion: Math.round(futureCorrosion * 1000) / 1000,
    rsf: Math.round(rsf * 1000) / 1000,
    rsfAllowable: RSFa,
    mawpActual: Math.round(mawpActual * 1000) / 1000,
    mawpRemaining: Math.round(mawpRemaining * 1000) / 1000,
    remainingLife: isFinite(remainingLife) ? Math.round(remainingLife * 10) / 10 : 999,
    pass: failureReasons.length === 0,
    failureReasons,
    warnings,
  };
}
