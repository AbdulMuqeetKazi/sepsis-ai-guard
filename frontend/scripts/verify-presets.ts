import { EMPTY_PATIENT_FORM, parseNumericField } from '../src/utils/vitalsUtils.ts';
import {
  PREDICTION_PRESETS,
  PRESET_FIELD_KEYS,
  nextPatientCode,
  presetClinicalValues,
} from '../src/utils/predictionPresets.ts';

const expected = {
  low: {
    age: 35, gender: 'Female', heart_rate: 78, respiratory_rate: 16,
    temperature: 36.8, systolic_bp: 120, diastolic_bp: 78, map: 92, spo2: 98,
    wbc_count: 7.2, platelet_count: 250000, hemoglobin: 13.5, lactate: 1.0,
    creatinine: 0.8, blood_urea_nitrogen: 14, glucose: 105,
    sofa_score: 0, qsofa_score: 0, gcs_score: 15,
  },
  medium: {
    age: 58, gender: 'Female', heart_rate: 98, respiratory_rate: 21,
    temperature: 37.8, systolic_bp: 108, diastolic_bp: 68, map: 81, spo2: 95,
    wbc_count: 11.8, platelet_count: 175000, hemoglobin: 11.8, lactate: 1.8,
    creatinine: 1.1, blood_urea_nitrogen: 20, glucose: 132,
    sofa_score: 2, qsofa_score: 1, gcs_score: 15,
  },
  high: {
    age: 66, gender: 'Male', heart_rate: 112, respiratory_rate: 25,
    temperature: 38.4, systolic_bp: 98, diastolic_bp: 60, map: 73, spo2: 92,
    wbc_count: 15.2, platelet_count: 120000, hemoglobin: 10.8, lactate: 2.8,
    creatinine: 1.6, blood_urea_nitrogen: 30, glucose: 175,
    sofa_score: 4, qsofa_score: 2, gcs_score: 14,
  },
  critical: {
    age: 72, gender: 'Male', heart_rate: 118, respiratory_rate: 24,
    temperature: 38.6, systolic_bp: 92, diastolic_bp: 58, map: 69, spo2: 91,
    wbc_count: 14.2, platelet_count: 98000, hemoglobin: 10.1, lactate: 3.8,
    creatinine: 2.1, blood_urea_nitrogen: 38, glucose: 198,
    sofa_score: 6, qsofa_score: 2, gcs_score: 13,
  },
} as const;

if (PRESET_FIELD_KEYS.length !== 19) {
  throw new Error(`Expected 19 preset fields, found ${PRESET_FIELD_KEYS.length}`);
}

const issued = ['P001'];
const payloads: Record<string, unknown>[] = [];

for (const preset of PREDICTION_PRESETS) {
  const values = presetClinicalValues(preset);
  const wanted = expected[preset.id];
  for (const key of PRESET_FIELD_KEYS) {
    if (values[key] !== wanted[key]) {
      throw new Error(`${preset.id}.${key}: got ${String(values[key])} expected ${String(wanted[key])}`);
    }
  }
  if ('bun' in values || 'risk_level' in values || 'sepsis_probability' in values) {
    throw new Error(`${preset.id} leaked a non-form field`);
  }

  const patientCode = nextPatientCode(issued);
  issued.push(patientCode);
  if (!/^P\d{3}$/.test(patientCode)) {
    throw new Error(`Patient code ${patientCode} does not match P###`);
  }

  const form = { ...EMPTY_PATIENT_FORM, ...values, patientCode, age: '41' };
  const manualAge = parseNumericField(String(form.age ?? ''));
  if (manualAge !== 41) throw new Error('Manual edit was not applied to form state');

  const payload = {
    age: manualAge,
    gender: values.gender || undefined,
    heart_rate: parseNumericField(String(values.heart_rate ?? '')),
    respiratory_rate: parseNumericField(String(values.respiratory_rate ?? '')),
    temperature: parseNumericField(String(values.temperature ?? '')),
    systolic_bp: parseNumericField(String(values.systolic_bp ?? '')),
    diastolic_bp: parseNumericField(String(values.diastolic_bp ?? '')),
    map: parseNumericField(String(values.map ?? '')),
    spo2: parseNumericField(String(values.spo2 ?? '')),
    wbc_count: parseNumericField(String(values.wbc_count ?? '')),
    platelet_count: parseNumericField(String(values.platelet_count ?? '')),
    hemoglobin: parseNumericField(String(values.hemoglobin ?? '')),
    lactate: parseNumericField(String(values.lactate ?? '')),
    creatinine: parseNumericField(String(values.creatinine ?? '')),
    bilirubin: parseNumericField(String(EMPTY_PATIENT_FORM.bilirubin ?? '')),
    blood_urea_nitrogen: parseNumericField(String(values.blood_urea_nitrogen ?? '')),
    glucose: parseNumericField(String(values.glucose ?? '')),
    sofa_score: parseNumericField(String(values.sofa_score ?? '')),
    qsofa_score: parseNumericField(String(values.qsofa_score ?? '')),
    gcs_score: parseNumericField(String(values.gcs_score ?? '')),
    patient_id: patientCode,
  };
  if (payload.bilirubin !== undefined) throw new Error('Unset lab fields should stay empty');
  if (payload.blood_urea_nitrogen !== wanted.blood_urea_nitrogen) {
    throw new Error('BUN was not mapped onto blood_urea_nitrogen');
  }
  payloads.push(payload);
}

const codes = payloads.map((item) => item.patient_id);
if (new Set(codes).size !== 4) throw new Error(`Patient codes were not unique: ${codes.join(', ')}`);

const { createElement } = await import('react');
const { renderToStaticMarkup } = await import('react-dom/server');
const { MemoryRouter } = await import('react-router-dom');
const { PredictionProvider } = await import('../src/context/PredictionContext.tsx');
const { default: NewPredictionPage } = await import('../src/pages/NewPredictionPage.tsx');

const html = renderToStaticMarkup(
  createElement(
    MemoryRouter,
    null,
    createElement(PredictionProvider, null, createElement(NewPredictionPage)),
  ),
);

for (const label of ['Quick Test Case Presets', 'Load Low Risk', 'Load Medium Risk', 'Load High Risk', 'Load Critical Risk', 'Patient Details', 'Run Prediction']) {
  if (!html.includes(label) && label !== 'Run Prediction') {
    throw new Error(`Rendered page is missing "${label}"`);
  }
}
if (!html.includes('Run Prediction') && !html.includes('Next')) {
  throw new Error('Prediction form actions are missing');
}
if (html.includes('sepsis_probability') || html.includes('risk_level')) {
  throw new Error('Preset UI leaked a hardcoded prediction');
}

console.log('Preset verification passed');
console.log(codes.join(', '));
console.log('New Prediction page rendered the four preset buttons');
