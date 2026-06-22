/**
 * components/patients/PatientDetail.jsx
 * Full patient detail page: header card, 5 sparkline charts, vitals table,
 * medications/allergies lists, and floating "Add Vitals" FAB.
 */
import React, { useEffect, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, Activity, Heart, Wind, Thermometer, Droplets,
  Brain, Phone, User, Pill, AlertCircle, Calendar, Edit,
  Plus, Loader2
} from 'lucide-react'
import {
  LineChart, Line, Tooltip, ResponsiveContainer, ReferenceLine
} from 'recharts'
import { format, subHours } from 'date-fns'
import clsx from 'clsx'
import usePatientStore from '../../store/patientStore'
import AddVitalsModal from './AddVitalsModal'

// --------------------------------------------------------------------------
// Status helpers
// --------------------------------------------------------------------------
const STATUS_CONFIG = {
  stable:     { badge: 'pill-stable',     label: 'Stable',     glow: 'glow-green' },
  warning:    { badge: 'pill-warning',    label: 'Warning',    glow: '' },
  critical:   { badge: 'pill-critical',   label: 'Critical',   glow: 'glow-red' },
  discharged: { badge: 'pill-discharged', label: 'Discharged', glow: '' },
}

const NEWS2_CONFIG = {
  low:    { cls: 'news2-low',    label: 'LOW RISK' },
  medium: { cls: 'news2-medium', label: 'MED RISK' },
  high:   { cls: 'news2-high',   label: 'HIGH RISK' },
}

const getNews2Risk = (score) => {
  if (score == null) return null
  if (score <= 4) return { risk: 'low', ...NEWS2_CONFIG.low }
  if (score <= 6) return { risk: 'medium', ...NEWS2_CONFIG.medium }
  return { risk: 'high', ...NEWS2_CONFIG.high }
}

// --------------------------------------------------------------------------
// Sparkline chart component
// --------------------------------------------------------------------------
const CHART_CONFIGS = {
  spo2:            { label: 'SpO₂', unit: '%', color: '#5a93f5', refLo: 94, refHi: 100 },
  heart_rate:      { label: 'Heart Rate', unit: 'bpm', color: '#f87171', refLo: 60, refHi: 100 },
  bp_systolic:     { label: 'Sys BP', unit: 'mmHg', color: '#c084fc', refLo: 110, refHi: 140 },
  temperature:     { label: 'Temp', unit: '°C', color: '#fb923c', refLo: 36.1, refHi: 37.5 },
  respiratory_rate:{ label: 'Resp Rate', unit: '/min', color: '#34d399', refLo: 12, refHi: 20 },
}

const CustomTooltip = ({ active, payload, label, unit }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-nexus-800/95 border border-nexus-600/30 rounded-lg px-3 py-2 text-xs shadow-xl">
      <p className="text-slate-400">{label}</p>
      <p className="font-bold text-white">
        {payload[0].value} {unit}
      </p>
    </div>
  )
}

const SparklineCard = ({ field, vitals24h }) => {
  const config = CHART_CONFIGS[field]
  const data = vitals24h.map((v) => ({
    t: format(new Date(v.timestamp), 'HH:mm'),
    v: v[field],
  })).reverse()

  const latest = data[data.length - 1]?.v

  const isOutOfRange =
    latest != null && (latest < config.refLo || latest > config.refHi)

  return (
    <div className={clsx(
      'card-sm p-4 transition-all duration-200',
      isOutOfRange && 'border-amber-500/30 bg-amber-500/5'
    )}>
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-medium text-slate-400">{config.label}</span>
        <span className={clsx(
          'text-lg font-bold font-mono',
          isOutOfRange ? 'text-amber-400' : 'text-white'
        )}>
          {latest ?? '—'}{config.unit}
        </span>
      </div>
      <div className="h-16">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 4, right: 4, left: 4, bottom: 4 }}>
            <Line
              type="monotone"
              dataKey="v"
              stroke={isOutOfRange ? '#f59e0b' : config.color}
              strokeWidth={1.5}
              dot={false}
              isAnimationActive={false}
            />
            <ReferenceLine y={config.refLo} stroke={config.color} strokeDasharray="2 4" strokeOpacity={0.3} />
            <ReferenceLine y={config.refHi} stroke={config.color} strokeDasharray="2 4" strokeOpacity={0.3} />
            <Tooltip
              content={<CustomTooltip unit={config.unit} />}
              cursor={{ stroke: 'rgba(255,255,255,0.1)', strokeWidth: 1 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="flex justify-between mt-1">
        <span className="text-[10px] text-slate-600">
          normal: {config.refLo}–{config.refHi}{config.unit}
        </span>
        {isOutOfRange && (
          <span className="text-[10px] text-amber-400 font-medium">Out of range</span>
        )}
      </div>
    </div>
  )
}

// --------------------------------------------------------------------------
// Main PatientDetail
// --------------------------------------------------------------------------
export default function PatientDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const {
    selectedPatient, vitals, isLoading, isVitalsLoading,
    loadPatient, loadVitals, showAddVitalsModal, openAddVitals, openPatientForm,
  } = usePatientStore()

  useEffect(() => {
    loadPatient(Number(id))
    loadVitals(Number(id), 96)
  }, [id])

  const now = new Date()
  const cutoff24h = subHours(now, 24)

  const vitals24h = useMemo(() =>
    vitals.filter((v) => new Date(v.timestamp) >= cutoff24h),
    [vitals]
  )

  const latestVital = vitals[0]
  const latestNews2 = latestVital ? getNews2Risk(latestVital.news2_score) : null
  const patient = selectedPatient

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-nexus-200 animate-spin" />
      </div>
    )
  }

  if (!patient) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        Patient not found.
      </div>
    )
  }

  const statusCfg = STATUS_CONFIG[patient.condition_status] || STATUS_CONFIG.stable

  return (
    <div className="min-h-screen p-6 animate-fade-in">
      {/* Back button */}
      <button
        id="back-to-list-btn"
        onClick={() => navigate('/patients')}
        className="btn-secondary mb-6 text-sm"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Registry
      </button>

      {/* Patient Header Card */}
      <div className={clsx('card p-6 mb-6', patient.condition_status === 'critical' && 'glow-red')}>
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Avatar & identity */}
          <div className="flex items-start gap-5">
            <div className="relative flex-shrink-0">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-nexus-400 to-nexus-600 flex items-center justify-center text-3xl font-bold text-white shadow-lg">
                {patient.name.charAt(0)}
              </div>
              <div className={clsx(
                'absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-nexus-800',
                patient.condition_status === 'stable'     && 'bg-emerald-400',
                patient.condition_status === 'warning'    && 'bg-amber-400',
                patient.condition_status === 'critical'   && 'bg-red-400 animate-pulse',
                patient.condition_status === 'discharged' && 'bg-slate-400',
              )} />
            </div>

            <div>
              <h1 className="text-2xl font-bold text-white">{patient.name}</h1>
              <p className="text-slate-400 text-sm mt-0.5">
                {patient.age} years • {patient.gender} • {patient.blood_type}
              </p>
              <div className="flex items-center gap-2 mt-3">
                <span className={statusCfg.badge}>
                  {statusCfg.label}
                </span>
                <span className="font-mono text-xs bg-nexus-700/60 px-2 py-0.5 rounded text-nexus-100">
                  {patient.patient_code}
                </span>
                {latestNews2 && (
                  <span className={latestNews2.cls}>
                    NEWS2: {latestVital.news2_score} · {latestNews2.label}
                  </span>
                )}
                {latestVital?.urgency_flag && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse-fast">
                    <AlertCircle className="w-3 h-3" /> URGENT
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Info grid */}
          <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3 lg:border-l lg:border-nexus-700/40 lg:pl-6">
            {[
              { icon: Activity, label: 'Ward / Bed', value: `${patient.ward} / Bed ${patient.bed_number}` },
              { icon: Calendar, label: 'Admitted', value: format(new Date(patient.admission_date), 'dd MMM yyyy') },
              { icon: User, label: 'Physician', value: patient.doctor_name },
              { icon: Brain, label: 'Diagnosis', value: patient.diagnosis },
              { icon: Phone, label: 'Emergency Contact', value: patient.emergency_contact_name || '—' },
              { icon: Phone, label: 'Emergency Phone', value: patient.emergency_contact_phone || '—' },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label}>
                <p className="text-[10px] text-slate-500 uppercase tracking-wider flex items-center gap-1">
                  <Icon className="w-3 h-3" /> {label}
                </p>
                <p className="text-sm text-slate-200 font-medium mt-0.5 truncate">{value}</p>
              </div>
            ))}
          </div>

          {/* Edit button */}
          <div className="flex-shrink-0">
            <button
              id="edit-patient-detail-btn"
              onClick={() => openPatientForm(patient)}
              className="btn-secondary"
            >
              <Edit className="w-4 h-4" />
              Edit
            </button>
          </div>
        </div>
      </div>

      {/* 5 Sparkline Charts */}
      <div className="mb-6">
        <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">
          Vitals — Last 24 Hours
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {Object.keys(CHART_CONFIGS).map((field) => (
            <SparklineCard key={field} field={field} vitals24h={vitals24h} />
          ))}
        </div>
      </div>

      {/* Bottom grid: left = vitals table, right = sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Vitals history table */}
        <div className="lg:col-span-2 card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-nexus-700/40">
            <h2 className="font-semibold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-nexus-100" />
              Vitals History
            </h2>
            {isVitalsLoading && <Loader2 className="w-4 h-4 animate-spin text-slate-500" />}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-nexus-800/60">
                <tr>
                  {['Time', 'SpO₂', 'HR', 'BP', 'Temp', 'RR', 'AVPU', 'NEWS2'].map((h) => (
                    <th key={h} className="table-header text-center">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {vitals.slice(0, 20).map((v) => {
                  const risk = getNews2Risk(v.news2_score)
                  return (
                    <tr key={v.id} className="table-row">
                      <td className="table-cell text-xs text-slate-500 whitespace-nowrap">
                        {format(new Date(v.timestamp), 'dd MMM HH:mm')}
                      </td>
                      <td className={clsx('table-cell text-center font-mono text-sm',
                        v.spo2 < 94 ? 'text-red-400' : v.spo2 < 96 ? 'text-amber-400' : 'text-emerald-400')}>
                        {v.spo2}%
                      </td>
                      <td className={clsx('table-cell text-center font-mono text-sm',
                        v.heart_rate > 110 || v.heart_rate < 50 ? 'text-red-400' : 'text-slate-300')}>
                        {v.heart_rate}
                      </td>
                      <td className="table-cell text-center font-mono text-sm text-slate-300">
                        {v.bp_systolic}/{v.bp_diastolic}
                      </td>
                      <td className={clsx('table-cell text-center font-mono text-sm',
                        v.temperature > 38.5 || v.temperature < 35.5 ? 'text-amber-400' : 'text-slate-300')}>
                        {v.temperature}°
                      </td>
                      <td className={clsx('table-cell text-center font-mono text-sm',
                        v.respiratory_rate > 20 || v.respiratory_rate < 12 ? 'text-amber-400' : 'text-slate-300')}>
                        {v.respiratory_rate}
                      </td>
                      <td className="table-cell text-center">
                        <span className={clsx(
                          'text-xs font-bold px-1.5 py-0.5 rounded',
                          v.consciousness_level === 'A'
                            ? 'text-emerald-400'
                            : 'text-red-400 bg-red-500/10'
                        )}>
                          {v.consciousness_level}
                        </span>
                      </td>
                      <td className="table-cell text-center">
                        {risk && (
                          <span className={risk.cls}>
                            {v.news2_score}
                          </span>
                        )}
                        {v.urgency_flag && <span className="ml-1 text-red-400 text-xs">⚠</span>}
                      </td>
                    </tr>
                  )
                })}
                {vitals.length === 0 && !isVitalsLoading && (
                  <tr>
                    <td colSpan={8} className="table-cell text-center text-slate-500 py-8">
                      No vitals recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Sidebar: meds, allergies, emergency */}
        <div className="space-y-4">
          {/* Medications */}
          <div className="card-sm p-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-3">
              <Pill className="w-4 h-4 text-nexus-100" />
              Medications
              <span className="ml-auto text-xs text-slate-500">{patient.medications?.length || 0}</span>
            </h3>
            {patient.medications?.length > 0 ? (
              <ul className="space-y-1.5">
                {patient.medications.map((med, i) => (
                  <li key={i} className="text-xs text-slate-300 flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-nexus-300 mt-1.5 flex-shrink-0" />
                    {med}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500">No medications listed.</p>
            )}
          </div>

          {/* Allergies */}
          <div className="card-sm p-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-3">
              <AlertCircle className="w-4 h-4 text-amber-400" />
              Allergies
              <span className="ml-auto text-xs text-slate-500">{patient.allergies?.length || 0}</span>
            </h3>
            {patient.allergies?.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {patient.allergies.map((a, i) => (
                  <span key={i} className="px-2.5 py-1 rounded-full text-xs font-medium bg-red-500/10 text-red-400 border border-red-500/20">
                    {a}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">No known allergies.</p>
            )}
          </div>

          {/* Emergency Contact */}
          <div className="card-sm p-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-3">
              <Phone className="w-4 h-4 text-emerald-400" />
              Emergency Contact
            </h3>
            <p className="text-sm text-slate-200 font-medium">
              {patient.emergency_contact_name || '—'}
            </p>
            <a
              href={`tel:${patient.emergency_contact_phone}`}
              className="text-xs text-nexus-100 hover:text-nexus-50 transition-colors mt-0.5 block"
            >
              {patient.emergency_contact_phone || '—'}
            </a>
          </div>
        </div>
      </div>

      {/* Floating Add Vitals FAB */}
      <button
        id="add-vitals-fab"
        onClick={openAddVitals}
        className="fixed bottom-8 right-8 w-14 h-14 rounded-2xl bg-nexus-300 hover:bg-nexus-200 text-white shadow-xl shadow-nexus-300/30 flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95"
        title="Add Vitals"
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* Add Vitals Modal */}
      {showAddVitalsModal && <AddVitalsModal patientId={Number(id)} />}
    </div>
  )
}
