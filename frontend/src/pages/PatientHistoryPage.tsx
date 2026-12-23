import { Bot, Eye, PlusCircle, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Card,
  DemoNotice,
  ErrorBanner,
  LoadingState,
  RiskBadge,
} from '../components/common/UiPrimitives';
import { PageHeader } from '../components/layout/PageHeader';
import { usePredictionSession } from '../context/PredictionContext';
import * as patientService from '../services/patientService';
import type { PatientHistoryRecord } from '../types/api';
import { formatDateTime, safeValue } from '../utils/formatters';
import { formatProbability, normalizeRiskLevel } from '../utils/riskUtils';
import { deriveAbnormalFeatures } from '../utils/vitalsUtils';

export default function PatientHistoryPage() {
  const navigate = useNavigate();
  const { setSession } = usePredictionSession();
  const [records, setRecords] = useState<PatientHistoryRecord[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'low' | 'medium' | 'high' | 'critical'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    patientService
      .getPatientHistory(50)
      .then((data) => setRecords(data.history))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load patient history'))
      .finally(() => setLoading(false));
  }, []);

  const openRecordInSession = (record: PatientHistoryRecord, targetRoute: '/predict/result' | '/assistant') => {
    const formData = record.vitals ?? {};
    setSession({
      patientCode: record.patient_id,
      formData,
      result: {
        sepsis_probability: record.sepsis_probability,
        risk_level: record.risk_level,
        prediction: record.prediction,
        explanation: record.explanation ?? [],
        recommendation: record.recommendation ?? '',
        agent_summary: {},
        model_version: record.model_version ?? 'v1.0.0',
        patient_uuid: record.patient_uuid ?? null,
        vitals_id: record.vitals_id ?? null,
        prediction_id: record.prediction_id ?? null,
        alert_id: record.alert_id ?? null,
      },
      abnormalFeatures: deriveAbnormalFeatures(formData),
    });
    navigate(targetRoute);
  };

  const filtered = records.filter((record) => {
    const matchesSearch =
      record.patient_id.toLowerCase().includes(search.toLowerCase()) ||
      String(record.gender ?? '').toLowerCase().includes(search.toLowerCase());
    const matchesFilter =
      filter === 'all' || normalizeRiskLevel(String(record.risk_level)) === filter;
    return matchesSearch && matchesFilter;
  });

  if (loading) return <LoadingState message="Loading patient history…" />;

  return (
    <div className="max-w-6xl space-y-4">
      <PageHeader
        title="Patient History"
        description="Saved patient prediction records across all risk levels from the backend."
        action={
          <Link
            to="/predict"
            className="flex items-center gap-2 rounded-lg bg-[#00478d] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#00386f]"
          >
            <PlusCircle size={15} /> New Patient
          </Link>
        }
      />

      {error && <ErrorBanner message={error} />}

      <Card className="p-5">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row">
          <div className="flex max-w-sm flex-1 items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2">
            <Search size={14} className="text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by patient ID or gender…"
              className="flex-1 bg-transparent text-sm outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {(['all', 'critical', 'high', 'medium', 'low'] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                  filter === value
                    ? 'bg-[#00478d] text-white'
                    : 'border border-[#E2E8F0] text-slate-600 hover:bg-slate-50'
                }`}
              >
                {value === 'all' ? 'All' : value.charAt(0).toUpperCase() + value.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <DemoNotice message="No matching prediction records found." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-left text-xs text-slate-500">
                  <th className="py-3 pr-4">Patient ID</th>
                  <th className="py-3 pr-4">Age</th>
                  <th className="py-3 pr-4">Gender</th>
                  <th className="py-3 pr-4">Risk / Probability</th>
                  <th className="py-3 pr-4">Last Prediction</th>
                  <th className="py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((record) => (
                  <tr key={record.prediction_id} className="border-b border-[#E2E8F0]/60">
                    <td className="py-3 pr-4 font-mono text-xs text-slate-700">{record.patient_id}</td>
                    <td className="py-3 pr-4 text-slate-600">{safeValue(record.age)}</td>
                    <td className="py-3 pr-4 text-slate-600">{safeValue(record.gender)}</td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <RiskBadge riskLevel={record.risk_level} />
                        <span className="text-xs font-medium text-slate-500">
                          {formatProbability(record.sepsis_probability)}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-500">
                      {record.created_at ? formatDateTime(record.created_at) : '—'}
                    </td>
                    <td className="py-3">
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => openRecordInSession(record, '/predict/result')}
                          className="flex items-center gap-1 rounded border border-[#00478d]/30 px-2 py-1 text-xs text-[#00478d] hover:bg-[#00478d]/10"
                        >
                          <Eye size={11} /> View Details
                        </button>
                        <button
                          type="button"
                          onClick={() => openRecordInSession(record, '/assistant')}
                          className="flex items-center gap-1 rounded border border-teal-200 px-2 py-1 text-xs text-teal-700 hover:bg-teal-50"
                        >
                          <Bot size={11} /> Ask AI
                        </button>
                        <Link
                          to="/alerts"
                          className="flex items-center gap-1 rounded border border-orange-200 px-2 py-1 text-xs text-orange-700 hover:bg-orange-50"
                        >
                          View Alerts
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
