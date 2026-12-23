import type { PatientInput } from '../types/api';

export type PredictionPresetId = 'low' | 'medium' | 'high' | 'critical';

/**
 * Demonstration form values only. These names are not prediction results.
 * The source key `bun` is the existing Blood Urea Nitrogen field
 * (`blood_urea_nitrogen`); the prediction payload is unchanged.
 */
export interface PredictionPreset {
  id: PredictionPresetId;
  label: string;
  values: PatientInput;
}

export const PREDICTION_PRESETS: PredictionPreset[] = [
  {
    id: 'low',
    label: 'Load Low Risk',
    values: {
      age: 35,
      gender: 'Female',
      heart_rate: 78,
      respiratory_rate: 16,
      temperature: 36.8,
      systolic_bp: 120,
      diastolic_bp: 78,
      map: 92,
      spo2: 98,
      wbc_count: 7.2,
      platelet_count: 250000,
      hemoglobin: 13.5,
      lactate: 1.0,
      creatinine: 0.8,
      bilirubin: 0.6,
      blood_urea_nitrogen: 14,
      glucose: 105,
      ph_level: 7.4,
      pao2: 95,
      paco2: 40,
      sofa_score: 0,
      qsofa_score: 0,
      gcs_score: 15,
      urine_output: 80,
      shock_index: 0.65,
      icu_los: 1,
    },
  },
  {
    id: 'medium',
    label: 'Load Medium Risk',
    values: {
      age: 58,
      gender: 'Female',
      heart_rate: 98,
      respiratory_rate: 21,
      temperature: 37.8,
      systolic_bp: 108,
      diastolic_bp: 68,
      map: 81,
      spo2: 95,
      wbc_count: 11.8,
      platelet_count: 175000,
      hemoglobin: 11.8,
      lactate: 1.8,
      creatinine: 1.1,
      blood_urea_nitrogen: 20,
      glucose: 132,
      sofa_score: 2,
      qsofa_score: 1,
      gcs_score: 15,
    },
  },
  {
    id: 'high',
    label: 'Load High Risk',
    values: {
      age: 66,
      gender: 'Male',
      heart_rate: 112,
      respiratory_rate: 25,
      temperature: 38.4,
      systolic_bp: 98,
      diastolic_bp: 60,
      map: 73,
      spo2: 92,
      wbc_count: 15.2,
      platelet_count: 120000,
      hemoglobin: 10.8,
      lactate: 2.8,
      creatinine: 1.6,
      blood_urea_nitrogen: 30,
      glucose: 175,
      sofa_score: 4,
      qsofa_score: 2,
      gcs_score: 14,
    },
  },
  {
    id: 'critical',
    label: 'Load Critical Risk',
    values: {
      age: 72,
      gender: 'Male',
      heart_rate: 118,
      respiratory_rate: 24,
      temperature: 38.6,
      systolic_bp: 92,
      diastolic_bp: 58,
      map: 69,
      spo2: 91,
      wbc_count: 14.2,
      platelet_count: 98000,
      hemoglobin: 10.1,
      lactate: 3.8,
      creatinine: 2.1,
      blood_urea_nitrogen: 38,
      glucose: 198,
      sofa_score: 6,
      qsofa_score: 2,
      gcs_score: 13,
    },
  },
];

export const PRESET_FIELD_KEYS = [
  'age',
  'gender',
  'heart_rate',
  'respiratory_rate',
  'temperature',
  'systolic_bp',
  'diastolic_bp',
  'map',
  'spo2',
  'wbc_count',
  'platelet_count',
  'hemoglobin',
  'lactate',
  'creatinine',
  'blood_urea_nitrogen',
  'glucose',
  'sofa_score',
  'qsofa_score',
  'gcs_score',
] as const satisfies readonly (keyof PatientInput)[];

export function getPredictionPreset(id: PredictionPresetId): PredictionPreset {
  const preset = PREDICTION_PRESETS.find((item) => item.id === id);
  if (!preset) {
    throw new Error(`Unknown prediction preset: ${id}`);
  }
  return preset;
}

/** Patient codes follow the existing P001-style identifier. */
export function nextPatientCode(usedCodes: readonly string[], seed = Date.now()): string {
  const used = new Set(usedCodes);
  let serial = Number(String(Math.abs(seed)).slice(-3));
  if (!Number.isFinite(serial)) serial = 100;

  for (let attempt = 0; attempt < 900; attempt += 1) {
    serial = serial >= 999 ? 100 : serial + 1;
    const code = `P${String(serial).padStart(3, '0')}`;
    if (!used.has(code)) return code;
  }

  return `P${String(Date.now()).slice(-3)}`;
}

export function presetClinicalValues(preset: PredictionPreset): PatientInput {
  const values: PatientInput = { ...preset.values };
  for (const key of PRESET_FIELD_KEYS) {
    if (values[key] == null) {
      throw new Error(`Preset ${preset.id} is missing ${key}`);
    }
  }
  return values;
}
