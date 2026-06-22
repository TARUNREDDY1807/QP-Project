/**
 * components/patients/PatientForm.jsx
 * Multi-step (3-step) patient registration / edit form.
 * Step 1: Basic Info  →  Step 2: Medical Info  →  Step 3: Assignment
 */
import React, { useState, useEffect, useCallback } from 'react'
import { X, ChevronRight, ChevronLeft, Check, Plus, Loader2, Bed } from 'lucide-react'
import clsx from 'clsx'
import usePatientStore from '../../store/patientStore'
import { fetchBeds } from '../../api/patients'

// --------------------------------------------------------------------------
// Common hospital allergens
// --------------------------------------------------------------------------
const COMMON_ALLERGENS = [
  'Penicillin', 'Amoxicillin', 'Aspirin', 'NSAIDs', 'Ibuprofen',
  'Codeine', 'Morphine', 'Sulfonamides', 'Cephalosporins', 'Latex',
  'Contrast Dye', 'Vancomycin', 'Lisinopril', 'Metformin', 'Warfarin',
]

const WARDS = ['ICU', 'General', 'Emergency', 'Paediatrics', 'Maternity', 'Surgical']
const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'unknown']

const NURSES = [
  { id: 2, name: 'Nurse Alice' },
  { id: 3, name: 'Nurse Bob' },
]

// --------------------------------------------------------------------------
// Step indicator
// --------------------------------------------------------------------------
const StepIndicator = ({ currentStep }) => {
  const steps = ['Basic Info', 'Medical Info', 'Assignment']
  return (
    <div className="flex items-center justify-center gap-0 mb-8">
      {steps.map((label, idx) => {
        const step = idx + 1
        const isDone = step < currentStep
        const isActive = step === currentStep
        return (
          <React.Fragment key={step}>
            <div className="flex flex-col items-center">
              <div className={isDone ? 'step-done' : isActive ? 'step-active' : 'step-inactive'}>
                {isDone ? <Check className="w-4 h-4" /> : step}
              </div>
              <span className={clsx(
                'text-[10px] mt-1.5 font-medium whitespace-nowrap',
                isActive ? 'text-nexus-100' : isDone ? 'text-emerald-400' : 'text-slate-600'
              )}>
                {label}
              </span>
            </div>
            {idx < steps.length - 1 && (
              <div className={clsx(
                'h-px w-16 mx-1 mt-[-10px]',
                step < currentStep ? 'bg-emerald-500/40' : 'bg-nexus-600/40'
              )} />
            )}
          </React.Fragment>
        )
      })}
    </div>
  )
}

// --------------------------------------------------------------------------
// Chip input for medications
// --------------------------------------------------------------------------
const ChipInput = ({ label, chips, onChange, placeholder }) => {
  const [inputVal, setInputVal] = useState('')

  const addChip = () => {
    const val = inputVal.trim()
    if (val && !chips.includes(val)) {
      onChange([...chips, val])
    }
    setInputVal('')
  }

  const removeChip = (chip) => onChange(chips.filter((c) => c !== chip))

  return (
    <div>
      <label className="label">{label}</label>
      <div className="flex flex-wrap gap-2 mb-2">
        {chips.map((chip) => (
          <span key={chip} className="chip">
            {chip}
            <button
              type="button"
              onClick={() => removeChip(chip)}
              className="text-slate-500 hover:text-red-400 transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addChip())}
          placeholder={placeholder}
          className="input flex-1"
        />
        <button type="button" onClick={addChip} className="btn-secondary px-3">
          <Plus className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}

// --------------------------------------------------------------------------
// Allergen multi-select
// --------------------------------------------------------------------------
const AllergenSelect = ({ selected, onChange }) => {
  const toggle = (allergen) => {
    onChange(
      selected.includes(allergen)
        ? selected.filter((a) => a !== allergen)
        : [...selected, allergen]
    )
  }
  return (
    <div>
      <label className="label">Allergies</label>
      <div className="flex flex-wrap gap-2">
        {COMMON_ALLERGENS.map((a) => (
          <button
            key={a}
            type="button"
            onClick={() => toggle(a)}
            className={clsx(
              'px-3 py-1 rounded-full text-xs font-medium border transition-all duration-150',
              selected.includes(a)
                ? 'bg-red-500/20 border-red-500/40 text-red-400'
                : 'bg-nexus-700/40 border-nexus-600/30 text-slate-400 hover:border-nexus-400/50'
            )}
          >
            {a}
          </button>
        ))}
      </div>
    </div>
  )
}

// --------------------------------------------------------------------------
// Bed availability checker
// --------------------------------------------------------------------------
const BedChecker = ({ ward, selectedBed, onChange }) => {
  const [beds, setBeds] = useState([])
  const [loading, setLoading] = useState(false)

  const loadBeds = useCallback(async () => {
    if (!ward) return
    setLoading(true)
    try {
      const data = await fetchBeds(ward)
      setBeds(data)
    } catch {
      setBeds([])
    } finally {
      setLoading(false)
    }
  }, [ward])

  useEffect(() => { loadBeds() }, [loadBeds])

  if (!ward) return null

  return (
    <div>
      <label className="label">
        <span className="flex items-center gap-1.5">
          <Bed className="w-3 h-3" /> Bed Availability — {ward}
          {loading && <Loader2 className="w-3 h-3 animate-spin" />}
        </span>
      </label>
      <div className="grid grid-cols-5 gap-1.5 mt-1">
        {beds.slice(0, 15).map((bed) => (
          <button
            key={bed.bed_number}
            type="button"
            disabled={bed.is_occupied && bed.bed_number !== selectedBed}
            onClick={() => !bed.is_occupied && onChange(bed.bed_number)}
            title={bed.is_occupied ? `Occupied: ${bed.patient_name}` : `Bed ${bed.bed_number} — available`}
            className={clsx(
              'py-2 rounded-lg text-xs font-mono font-bold transition-all border',
              bed.bed_number === selectedBed
                ? 'bg-nexus-300 text-white border-nexus-200'
                : bed.is_occupied
                  ? 'bg-red-500/10 text-red-500/60 border-red-500/20 cursor-not-allowed'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
            )}
          >
            {bed.bed_number}
          </button>
        ))}
      </div>
    </div>
  )
}

// --------------------------------------------------------------------------
// Main PatientForm
// --------------------------------------------------------------------------
const EMPTY_FORM = {
  name: '', age: '', gender: 'male',
  ward: '', bed_number: '',
  admission_date: new Date().toISOString().slice(0, 16),
  diagnosis: '', doctor_name: '',
  condition_status: 'stable',
  blood_type: 'unknown',
  allergies: [],
  medications: [],
  emergency_contact_name: '',
  emergency_contact_phone: '',
  assigned_nurse_id: '',
}

export default function PatientForm() {
  const { showPatientForm, editingPatient, isSaving, closePatientForm, registerPatient, editPatient } =
    usePatientStore()

  const [step, setStep] = useState(1)
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (editingPatient) {
      setForm({
        name: editingPatient.name || '',
        age: editingPatient.age || '',
        gender: editingPatient.gender || 'male',
        ward: editingPatient.ward || '',
        bed_number: editingPatient.bed_number || '',
        admission_date: editingPatient.admission_date
          ? new Date(editingPatient.admission_date).toISOString().slice(0, 16)
          : new Date().toISOString().slice(0, 16),
        diagnosis: editingPatient.diagnosis || '',
        doctor_name: editingPatient.doctor_name || '',
        condition_status: editingPatient.condition_status || 'stable',
        blood_type: editingPatient.blood_type || 'unknown',
        allergies: editingPatient.allergies || [],
        medications: editingPatient.medications || [],
        emergency_contact_name: editingPatient.emergency_contact_name || '',
        emergency_contact_phone: editingPatient.emergency_contact_phone || '',
        assigned_nurse_id: editingPatient.assigned_nurse_id || '',
      })
    } else {
      setForm(EMPTY_FORM)
    }
    setStep(1)
    setErrors({})
  }, [editingPatient, showPatientForm])

  const set_ = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }))
    setErrors((e) => ({ ...e, [field]: undefined }))
  }

  const validateStep = () => {
    const errs = {}
    if (step === 1) {
      if (!form.name.trim()) errs.name = 'Name is required'
      if (!form.age || form.age < 0 || form.age > 150) errs.age = 'Valid age required'
      if (!form.ward) errs.ward = 'Ward is required'
      if (!form.bed_number) errs.bed_number = 'Bed is required'
    }
    if (step === 2) {
      if (!form.diagnosis.trim()) errs.diagnosis = 'Diagnosis is required'
      if (!form.doctor_name.trim()) errs.doctor_name = 'Physician is required'
    }
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleNext = () => { if (validateStep()) setStep((s) => s + 1) }
  const handleBack = () => setStep((s) => s - 1)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validateStep()) return

    const payload = {
      ...form,
      age: parseInt(form.age),
      assigned_nurse_id: form.assigned_nurse_id ? parseInt(form.assigned_nurse_id) : null,
    }

    try {
      if (editingPatient) {
        await editPatient(editingPatient.id, payload)
      } else {
        await registerPatient(payload)
      }
    } catch {
      // error surfaced in store
    }
  }

  if (!showPatientForm) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={closePatientForm}
      />

      {/* Modal */}
      <div className="relative w-full max-w-2xl card p-6 animate-bounce-in max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-white">
            {editingPatient ? 'Edit Patient' : 'Register New Patient'}
          </h2>
          <button
            id="close-patient-form-btn"
            onClick={closePatientForm}
            className="btn-icon bg-nexus-700/40 hover:bg-red-500/20 text-slate-400 hover:text-red-400"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <StepIndicator currentStep={step} />

        <form onSubmit={handleSubmit}>
          {/* ---- Step 1: Basic Info ---- */}
          {step === 1 && (
            <div className="space-y-4 animate-fade-in">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="label">Full Name *</label>
                  <input
                    id="patient-name-input"
                    type="text"
                    value={form.name}
                    onChange={(e) => set_('name', e.target.value)}
                    placeholder="e.g. Eleanor Rigby"
                    className={clsx('input', errors.name && 'input-danger')}
                  />
                  {errors.name && <p className="text-xs text-red-400 mt-1">{errors.name}</p>}
                </div>

                <div>
                  <label className="label">Age *</label>
                  <input
                    id="patient-age-input"
                    type="number"
                    min="0" max="150"
                    value={form.age}
                    onChange={(e) => set_('age', e.target.value)}
                    placeholder="e.g. 45"
                    className={clsx('input', errors.age && 'input-danger')}
                  />
                  {errors.age && <p className="text-xs text-red-400 mt-1">{errors.age}</p>}
                </div>

                <div>
                  <label className="label">Gender</label>
                  <select
                    id="patient-gender-select"
                    value={form.gender}
                    onChange={(e) => set_('gender', e.target.value)}
                    className="input appearance-none"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="label">Ward *</label>
                  <select
                    id="patient-ward-select"
                    value={form.ward}
                    onChange={(e) => { set_('ward', e.target.value); set_('bed_number', '') }}
                    className={clsx('input appearance-none', errors.ward && 'input-danger')}
                  >
                    <option value="">Select ward…</option>
                    {WARDS.map((w) => <option key={w} value={w}>{w}</option>)}
                  </select>
                  {errors.ward && <p className="text-xs text-red-400 mt-1">{errors.ward}</p>}
                </div>

                <div>
                  <label className="label">Bed Number *</label>
                  <input
                    id="patient-bed-input"
                    type="text"
                    value={form.bed_number}
                    onChange={(e) => set_('bed_number', e.target.value)}
                    placeholder="e.g. 5"
                    className={clsx('input', errors.bed_number && 'input-danger')}
                  />
                  {errors.bed_number && <p className="text-xs text-red-400 mt-1">{errors.bed_number}</p>}
                </div>

                <div className="col-span-2">
                  <BedChecker
                    ward={form.ward}
                    selectedBed={form.bed_number}
                    onChange={(bed) => set_('bed_number', bed)}
                  />
                </div>

                <div className="col-span-2">
                  <label className="label">Admission Date & Time</label>
                  <input
                    id="patient-admission-input"
                    type="datetime-local"
                    value={form.admission_date}
                    onChange={(e) => set_('admission_date', e.target.value)}
                    className="input"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ---- Step 2: Medical Info ---- */}
          {step === 2 && (
            <div className="space-y-4 animate-fade-in">
              <div>
                <label className="label">Diagnosis *</label>
                <input
                  id="patient-diagnosis-input"
                  type="text"
                  value={form.diagnosis}
                  onChange={(e) => set_('diagnosis', e.target.value)}
                  placeholder="e.g. Acute Myocardial Infarction"
                  className={clsx('input', errors.diagnosis && 'input-danger')}
                />
                {errors.diagnosis && <p className="text-xs text-red-400 mt-1">{errors.diagnosis}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Attending Physician *</label>
                  <input
                    id="patient-doctor-input"
                    type="text"
                    value={form.doctor_name}
                    onChange={(e) => set_('doctor_name', e.target.value)}
                    placeholder="Dr. Sarah Kim"
                    className={clsx('input', errors.doctor_name && 'input-danger')}
                  />
                  {errors.doctor_name && <p className="text-xs text-red-400 mt-1">{errors.doctor_name}</p>}
                </div>

                <div>
                  <label className="label">Blood Type</label>
                  <select
                    id="patient-blood-select"
                    value={form.blood_type}
                    onChange={(e) => set_('blood_type', e.target.value)}
                    className="input appearance-none"
                  >
                    {BLOOD_TYPES.map((bt) => <option key={bt} value={bt}>{bt}</option>)}
                  </select>
                </div>

                <div>
                  <label className="label">Condition Status</label>
                  <select
                    id="patient-status-select"
                    value={form.condition_status}
                    onChange={(e) => set_('condition_status', e.target.value)}
                    className="input appearance-none"
                  >
                    <option value="stable">Stable</option>
                    <option value="warning">Warning</option>
                    <option value="critical">Critical</option>
                    <option value="discharged">Discharged</option>
                  </select>
                </div>
              </div>

              <AllergenSelect
                selected={form.allergies}
                onChange={(v) => set_('allergies', v)}
              />

              <ChipInput
                label="Medications"
                chips={form.medications}
                onChange={(v) => set_('medications', v)}
                placeholder="Type medication + press Enter…"
              />
            </div>
          )}

          {/* ---- Step 3: Assignment ---- */}
          {step === 3 && (
            <div className="space-y-4 animate-fade-in">
              <div>
                <label className="label">Assign Nurse</label>
                <select
                  id="patient-nurse-select"
                  value={form.assigned_nurse_id}
                  onChange={(e) => set_('assigned_nurse_id', e.target.value)}
                  className="input appearance-none"
                >
                  <option value="">No nurse assigned</option>
                  {NURSES.map((n) => (
                    <option key={n.id} value={n.id}>{n.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Emergency Contact Name</label>
                  <input
                    id="emergency-name-input"
                    type="text"
                    value={form.emergency_contact_name}
                    onChange={(e) => set_('emergency_contact_name', e.target.value)}
                    placeholder="e.g. John Doe"
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Emergency Contact Phone</label>
                  <input
                    id="emergency-phone-input"
                    type="tel"
                    value={form.emergency_contact_phone}
                    onChange={(e) => set_('emergency_contact_phone', e.target.value)}
                    placeholder="+1-555-0000"
                    className="input"
                  />
                </div>
              </div>

              {/* Summary preview */}
              <div className="card-sm p-4 space-y-2">
                <h3 className="text-xs font-semibold uppercase text-slate-500 tracking-wider">Summary</h3>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                  {[
                    ['Name', form.name],
                    ['Age / Gender', `${form.age} / ${form.gender}`],
                    ['Ward / Bed', `${form.ward} / ${form.bed_number}`],
                    ['Diagnosis', form.diagnosis],
                    ['Status', form.condition_status],
                    ['Allergies', form.allergies.join(', ') || 'None'],
                  ].map(([k, v]) => (
                    <React.Fragment key={k}>
                      <span className="text-slate-500 text-xs">{k}</span>
                      <span className="text-slate-200 text-xs font-medium truncate">{v || '—'}</span>
                    </React.Fragment>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Navigation buttons */}
          <div className="flex items-center justify-between mt-8 pt-4 border-t border-nexus-700/40">
            {step > 1 ? (
              <button
                type="button"
                id="form-back-btn"
                onClick={handleBack}
                className="btn-secondary"
              >
                <ChevronLeft className="w-4 h-4" />
                Back
              </button>
            ) : (
              <div />
            )}

            {step < 3 ? (
              <button
                type="button"
                id="form-next-btn"
                onClick={handleNext}
                className="btn-primary"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                id="form-submit-btn"
                disabled={isSaving}
                className="btn-primary disabled:opacity-60"
              >
                {isSaving ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</>
                ) : (
                  <><Check className="w-4 h-4" /> {editingPatient ? 'Save Changes' : 'Register Patient'}</>
                )}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}
