/**
 * components/patients/AddVitalsModal.jsx
 * Slide-in panel from right: all vital inputs with live NEWS2 preview,
 * color-coded inputs when out of range, and pulse submit animation.
 */
import React, { useState, useEffect, useCallback } from 'react'
import { X, Activity, Loader2, CheckCircle, AlertTriangle } from 'lucide-react'
import clsx from 'clsx'
import usePatientStore from '../../store/patientStore'

// --------------------------------------------------------------------------
// NEWS2 scoring replicated on the frontend for live preview
// --------------------------------------------------------------------------
function scoreRespiration(rr) {
  if (rr <= 8)  return 3
  if (rr <= 11) return 1
  if (rr <= 20) return 0
  if (rr <= 24) return 2
  return 3
}
function scoreSpo2(s) {
  if (s <= 91) return 3
  if (s <= 93) return 2
  if (s <= 95) return 1
  return 0
}
function scoreSystolic(sbp) {
  if (sbp <= 90)  return 3
  if (sbp <= 100) return 2
  if (sbp <= 110) return 1
  if (sbp <= 219) return 0
  return 3
}
function scoreHR(hr) {
  if (hr <= 40)  return 3
  if (hr <= 50)  return 1
  if (hr <= 90)  return 0
  if (hr <= 110) return 1
  if (hr <= 130) return 2
  return 3
}
function scoreTemp(t) {
  if (t <= 35.0) return 3
  if (t <= 36.0) return 1
  if (t <= 38.0) return 0
  if (t <= 39.0) return 1
  return 2
}
function scoreConsciousness(c) { return c === 'A' ? 0 : 3 }

function computeNews2(v) {
  const scores = {
    respiratory_rate: scoreRespiration(Number(v.respiratory_rate)),
    spo2:             scoreSpo2(Number(v.spo2)),
    bp_systolic:      scoreSystolic(Number(v.bp_systolic)),
    heart_rate:       scoreHR(Number(v.heart_rate)),
    temperature:      scoreTemp(Number(v.temperature)),
    consciousness:    scoreConsciousness(v.consciousness_level),
  }
  const total = Object.values(scores).reduce((a, b) => a + b, 0)
  const urgency = Object.values(scores).some((s) => s === 3)
  const risk = total <= 4 ? 'low' : total <= 6 ? 'medium' : 'high'
  return { total, urgency, risk, scores }
}

// --------------------------------------------------------------------------
// Range definitions for each vital field
// --------------------------------------------------------------------------
const FIELDS = [
  {
    key: 'spo2',
    label: 'SpO₂',
    unit: '%',
    placeholder: '96',
    hint: 'Normal: ≥ 96%',
    min: 70, max: 100, step: 0.1,
    warnLo: 95, dangerLo: 93, warnHi: null, dangerHi: null,
    type: 'number',
    icon: '🫧',
  },
  {
    key: 'heart_rate',
    label: 'Heart Rate',
    unit: 'bpm',
    placeholder: '75',
    hint: 'Normal: 51–90 bpm',
    min: 20, max: 300, step: 1,
    warnLo: 50, dangerLo: 40, warnHi: 110, dangerHi: 131,
    type: 'number',
    icon: '❤️',
  },
  {
    key: 'bp_systolic',
    label: 'Systolic BP',
    unit: 'mmHg',
    placeholder: '120',
    hint: 'Normal: 111–219 mmHg',
    min: 50, max: 300, step: 1,
    warnLo: 100, dangerLo: 90, warnHi: 219, dangerHi: 220,
    type: 'number',
    icon: '💉',
  },
  {
    key: 'bp_diastolic',
    label: 'Diastolic BP',
    unit: 'mmHg',
    placeholder: '80',
    hint: 'Normal: 60–90 mmHg',
    min: 30, max: 200, step: 1,
    warnLo: null, dangerLo: null, warnHi: null, dangerHi: null,
    type: 'number',
    icon: '📊',
  },
  {
    key: 'temperature',
    label: 'Temperature',
    unit: '°C',
    placeholder: '37.0',
    hint: 'Normal: 36.1–38.0 °C',
    min: 30, max: 45, step: 0.1,
    warnLo: 36.0, dangerLo: 35.0, warnHi: 38.1, dangerHi: 39.1,
    type: 'number',
    icon: '🌡️',
  },
  {
    key: 'respiratory_rate',
    label: 'Resp. Rate',
    unit: '/min',
    placeholder: '16',
    hint: 'Normal: 12–20 /min',
    min: 4, max: 60, step: 1,
    warnLo: 11, dangerLo: 8, warnHi: 20, dangerHi: 24,
    type: 'number',
    icon: '🫁',
  },
]

function getInputState(field, value) {
  if (!value && value !== 0) return 'normal'
  const v = Number(value)
  const { dangerLo, warnLo, dangerHi, warnHi } = field
  if ((dangerLo != null && v <= dangerLo) || (dangerHi != null && v >= dangerHi)) return 'danger'
  if ((warnLo != null && v <= warnLo) || (warnHi != null && v >= warnHi)) return 'warning'
  return 'normal'
}

// --------------------------------------------------------------------------
// NEWS2 Score Display
// --------------------------------------------------------------------------
const NEWS2Display = ({ result }) => {
  const { total, urgency, risk } = result

  const riskConfig = {
    low:    { cls: 'news2-low',    bg: 'bg-emerald-500/10', label: 'Low Risk' },
    medium: { cls: 'news2-medium', bg: 'bg-amber-500/10',   label: 'Medium Risk' },
    high:   { cls: 'news2-high',   bg: 'bg-red-500/10',     label: 'High Risk' },
  }[risk]

  return (
    <div className={clsx(
      'rounded-xl p-4 border transition-all duration-300',
      risk === 'low'    && 'border-emerald-500/20 bg-emerald-500/5',
      risk === 'medium' && 'border-amber-500/20 bg-amber-500/5',
      risk === 'high'   && 'border-red-500/20 bg-red-500/5',
    )}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-slate-500 uppercase tracking-wider">Live NEWS2 Score</p>
          <p className={clsx(
            'text-4xl font-black mt-0.5 transition-all duration-200',
            risk === 'low' ? 'text-emerald-400' : risk === 'medium' ? 'text-amber-400' : 'text-red-400'
          )}>
            {total}
          </p>
        </div>
        <div className="text-right">
          <span className={riskConfig.cls}>{riskConfig.label}</span>
          {urgency && (
            <div className="mt-1.5 flex items-center justify-end gap-1 text-red-400 text-xs">
              <AlertTriangle className="w-3 h-3" />
              Urgency flag
            </div>
          )}
        </div>
      </div>
      {/* Score breakdown bar */}
      <div className="mt-3 flex gap-1">
        {Array.from({ length: 20 }).map((_, i) => (
          <div
            key={i}
            className={clsx(
              'h-1.5 flex-1 rounded-full transition-colors duration-200',
              i < total
                ? risk === 'low' ? 'bg-emerald-400' : risk === 'medium' ? 'bg-amber-400' : 'bg-red-400'
                : 'bg-nexus-700/40'
            )}
          />
        ))}
      </div>
    </div>
  )
}

// --------------------------------------------------------------------------
// Main AddVitalsModal
// --------------------------------------------------------------------------
const EMPTY = {
  spo2: '',
  heart_rate: '',
  bp_systolic: '',
  bp_diastolic: '',
  temperature: '',
  respiratory_rate: '',
  consciousness_level: 'A',
  notes: '',
}

export default function AddVitalsModal({ patientId }) {
  const { closeAddVitals, submitVital, isSaving } = usePatientStore()
  const [form, setForm] = useState(EMPTY)
  const [news2, setNews2] = useState({ total: 0, urgency: false, risk: 'low', scores: {} })
  const [submitSuccess, setSubmitSuccess] = useState(false)

  const updateNews2 = useCallback((f) => {
    const allFilled =
      f.spo2 && f.heart_rate && f.bp_systolic && f.temperature && f.respiratory_rate
    if (allFilled) {
      setNews2(computeNews2(f))
    }
  }, [])

  const set_ = (key, value) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value }
      updateNews2(next)
      return next
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await submitVital(patientId, {
        spo2: Number(form.spo2),
        heart_rate: Number(form.heart_rate),
        bp_systolic: Number(form.bp_systolic),
        bp_diastolic: Number(form.bp_diastolic),
        temperature: Number(form.temperature),
        respiratory_rate: Number(form.respiratory_rate),
        consciousness_level: form.consciousness_level,
        notes: form.notes || null,
        manually_entered: true,
      })
      setSubmitSuccess(true)
      setTimeout(() => { setSubmitSuccess(false); setForm(EMPTY) }, 1500)
    } catch {
      // error surfaced in store
    }
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
        onClick={closeAddVitals}
      />

      {/* Slide-in panel */}
      <div className="fixed top-0 right-0 h-full w-full max-w-md z-50 animate-slide-in-right">
        <div className="h-full bg-nexus-800/95 backdrop-blur-md border-l border-nexus-600/30 flex flex-col shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-5 border-b border-nexus-700/40">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-nexus-300/10 text-nexus-100">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-white text-lg">Add Vitals</h2>
                <p className="text-xs text-slate-500">Manual reading entry</p>
              </div>
            </div>
            <button
              id="close-vitals-modal-btn"
              onClick={closeAddVitals}
              className="btn-icon bg-nexus-700/40 hover:bg-red-500/20 text-slate-400 hover:text-red-400"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Scrollable body */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            {/* NEWS2 Live Preview */}
            <NEWS2Display result={news2} />

            {/* Vital input fields */}
            <form id="add-vitals-form" onSubmit={handleSubmit}>
              <div className="space-y-4">
                {FIELDS.map((field) => {
                  const inputState = getInputState(field, form[field.key])
                  return (
                    <div key={field.key}>
                      <label
                        htmlFor={`vital-${field.key}`}
                        className="label"
                      >
                        {field.icon} {field.label}
                        <span className="ml-2 text-slate-600 normal-case">({field.unit})</span>
                      </label>
                      <input
                        id={`vital-${field.key}`}
                        type={field.type}
                        min={field.min}
                        max={field.max}
                        step={field.step}
                        value={form[field.key]}
                        onChange={(e) => set_(field.key, e.target.value)}
                        placeholder={field.placeholder}
                        required
                        className={clsx(
                          'input transition-all duration-200',
                          inputState === 'warning' && 'input-warning',
                          inputState === 'danger'  && 'input-danger',
                        )}
                      />
                      <div className="flex items-center justify-between mt-1">
                        <p className="text-[10px] text-slate-600">{field.hint}</p>
                        {inputState === 'warning' && (
                          <p className="text-[10px] text-amber-400 font-medium">⚠ Out of range</p>
                        )}
                        {inputState === 'danger' && (
                          <p className="text-[10px] text-red-400 font-medium animate-pulse">🔴 Critical value</p>
                        )}
                      </div>
                    </div>
                  )
                })}

                {/* Consciousness level */}
                <div>
                  <label className="label">🧠 Consciousness (AVPU)</label>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { val: 'A', label: 'Alert', desc: 'A' },
                      { val: 'V', label: 'Voice', desc: 'V' },
                      { val: 'P', label: 'Pain', desc: 'P' },
                      { val: 'U', label: 'Unresponsive', desc: 'U' },
                    ].map(({ val, label, desc }) => (
                      <button
                        key={val}
                        type="button"
                        id={`avpu-${val.toLowerCase()}`}
                        onClick={() => set_('consciousness_level', val)}
                        className={clsx(
                          'py-2.5 rounded-xl text-sm font-bold border transition-all duration-150',
                          form.consciousness_level === val
                            ? val === 'A'
                              ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                              : 'bg-red-500/20 border-red-500/40 text-red-400'
                            : 'bg-nexus-700/40 border-nexus-600/30 text-slate-400 hover:border-nexus-400/50'
                        )}
                        title={label}
                      >
                        {desc}
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] text-slate-600 mt-1">A=Alert, V=Voice, P=Pain, U=Unresponsive</p>
                </div>

                {/* Notes */}
                <div>
                  <label className="label">📝 Notes (optional)</label>
                  <textarea
                    id="vital-notes"
                    value={form.notes}
                    onChange={(e) => set_('notes', e.target.value)}
                    placeholder="Observations, context, or concerns…"
                    rows={3}
                    className="input resize-none"
                  />
                </div>
              </div>
            </form>
          </div>

          {/* Submit footer */}
          <div className="px-6 py-5 border-t border-nexus-700/40">
            <button
              id="submit-vitals-btn"
              type="submit"
              form="add-vitals-form"
              disabled={isSaving || submitSuccess}
              className={clsx(
                'w-full py-3 rounded-xl font-semibold text-sm transition-all duration-300',
                submitSuccess
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  : isSaving
                    ? 'bg-nexus-300/50 text-white cursor-not-allowed'
                    : 'bg-nexus-300 hover:bg-nexus-200 text-white shadow-lg shadow-nexus-300/20 hover:shadow-nexus-200/30 active:scale-95',
                isSaving && 'animate-pulse-fast'
              )}
            >
              {submitSuccess ? (
                <span className="flex items-center justify-center gap-2">
                  <CheckCircle className="w-5 h-5" />
                  Vitals Saved!
                </span>
              ) : isSaving ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Recording…
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <Activity className="w-5 h-5" />
                  Record Vitals
                </span>
              )}
            </button>
            {news2.urgency && (
              <p className="text-center text-xs text-red-400 mt-2 flex items-center justify-center gap-1 animate-pulse">
                <AlertTriangle className="w-3 h-3" />
                Urgent — Notify clinical team immediately
              </p>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
