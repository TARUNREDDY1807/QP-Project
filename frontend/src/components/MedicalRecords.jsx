import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { FileText, Search, User, Pill, Stethoscope, ClipboardList, RefreshCw, ChevronDown, ChevronUp, Calendar, Activity } from 'lucide-react'

const api = axios.create({ baseURL: '/api' })
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('mqx_token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

const CYAN='#00D4FF', GREEN='#00E676', AMBER='#FFB300', RED='#FF3D57', PURPLE='#7B2FBE', BLUE='#0066FF'

function Section({ title, icon: Icon, color, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="glass" style={{ border: `1px solid ${color}25` }}>
      <button className="w-full flex items-center justify-between p-4 text-left" onClick={() => setOpen(o => !o)}>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${color}18` }}>
            <Icon className="w-4 h-4" style={{ color }} />
          </div>
          <span className="font-semibold text-white text-sm">{title}</span>
        </div>
        {open ? <ChevronUp className="w-4 h-4" style={{ color: '#7B9BB8' }} /> : <ChevronDown className="w-4 h-4" style={{ color: '#7B9BB8' }} />}
      </button>
      {open && <div className="px-4 pb-4">{children}</div>}
    </div>
  )
}

export default function MedicalRecords() {
  const [patients, setPatients] = useState([])
  const [selected, setSelected] = useState(null)
  const [records, setRecords] = useState([])
  const [vitals, setVitals] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    api.get('/patients', { params: { size: 60 } }).then(r => setPatients(r.data.patients)).catch(() => {})
  }, [])

  const loadPatient = async (p) => {
    setSelected(p)
    setLoading(true)
    try {
      const [v] = await Promise.all([
        api.get(`/patients/${p.id}/vitals`).then(r => r.data),
      ])
      setVitals(v)
      // Synthetic medical records from patient data
      setRecords([
        { id: 1, date: p.admission_date?.slice(0,10) || '2026-06-01', type: 'Diagnosis', title: p.diagnosis || 'General Checkup', notes: `Primary diagnosis: ${p.diagnosis || 'N/A'}. Patient admitted to ${p.ward || 'General Ward'}.`, doctor: p.doctor || 'Dr. Staff', color: CYAN },
        { id: 2, date: '2026-06-05', type: 'Treatment', title: 'Treatment Protocol Initiated', notes: `Standard treatment protocol for ${p.diagnosis || 'condition'} started. Patient showing stable response.`, doctor: p.doctor || 'Dr. Staff', color: GREEN },
        { id: 3, date: '2026-06-10', type: 'Prescription', title: 'Medications Prescribed', notes: `Prescribed standard medications based on diagnosis. Follow-up in 7 days.`, doctor: p.doctor || 'Dr. Staff', color: AMBER },
        { id: 4, date: '2026-06-15', type: 'Follow-up', title: 'Follow-up Consultation', notes: `Patient reviewed. Vitals monitored. Condition: ${p.status || 'Stable'}.`, doctor: p.doctor || 'Dr. Staff', color: PURPLE },
      ])
    } finally { setLoading(false) }
  }

  const filtered = patients.filter(p =>
    p.name?.toLowerCase().includes(search.toLowerCase()) ||
    p.diagnosis?.toLowerCase().includes(search.toLowerCase())
  )

  const prescriptions = [
    { med: 'Metformin 500mg', dose: 'Twice daily', dur: '30 days', status: 'Active' },
    { med: 'Amlodipine 5mg', dose: 'Once daily', dur: '60 days', status: 'Active' },
    { med: 'Aspirin 75mg', dose: 'Once daily', dur: '90 days', status: 'Active' },
    { med: 'Omeprazole 20mg', dose: 'Before meals', dur: '14 days', status: 'Completed' },
  ]

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <FileText className="w-6 h-6" style={{ color: CYAN }} /> Medical Records
        </h2>
        <p className="text-sm mt-1" style={{ color: '#7B9BB8' }}>Complete patient medical history · Diagnoses · Prescriptions · Treatment notes</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Patient List */}
        <div className="glass p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4" style={{ color: '#7B9BB8' }} />
            <input className="input-field text-sm" placeholder="Search patient…"
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="space-y-1 max-h-[60vh] overflow-y-auto">
            {filtered.slice(0, 30).map(p => (
              <button key={p.id} onClick={() => loadPatient(p)}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-sm transition-all ${selected?.id === p.id ? 'border' : 'hover:bg-white/5'}`}
                style={selected?.id === p.id ? { background: `${CYAN}12`, borderColor: `${CYAN}40`, color: CYAN } : { color: '#7B9BB8' }}>
                <div className="font-medium text-white">{p.name}</div>
                <div className="text-xs mt-0.5" style={{ color: '#4A6480' }}>{p.diagnosis || 'No diagnosis'} · #{p.id}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Records Panel */}
        <div className="lg:col-span-2 space-y-4">
          {!selected ? (
            <div className="glass p-16 flex flex-col items-center justify-center gap-3" style={{ color: '#4A6480' }}>
              <FileText className="w-12 h-12 opacity-30" />
              <p className="text-sm">Select a patient to view medical records</p>
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="glass p-4" style={{ border: `1px solid ${CYAN}25` }}>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg"
                       style={{ background: `linear-gradient(135deg,${CYAN},${BLUE})` }}>
                    {selected.name?.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-lg">{selected.name}</h3>
                    <p className="text-sm" style={{ color: '#7B9BB8' }}>
                      Age {selected.age} · {selected.gender} · {selected.blood_group} · {selected.ward}
                    </p>
                  </div>
                  <div className="ml-auto">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      selected.status === 'Critical' ? 'badge-critical' :
                      selected.status === 'Active' ? 'badge-active' : 'badge-discharged'
                    }`}>{selected.status}</span>
                  </div>
                </div>
              </div>

              {loading ? (
                <div className="glass p-10 text-center" style={{ color: '#4A6480' }}>
                  <div className="w-8 h-8 border-2 rounded-full mx-auto mb-2 animate-spin" style={{ borderColor: `${CYAN}30`, borderTopColor: CYAN }} />
                  Loading records…
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Timeline */}
                  <Section title="Medical History Timeline" icon={Calendar} color={CYAN}>
                    <div className="space-y-3">
                      {records.map(r => (
                        <div key={r.id} className="flex gap-3">
                          <div className="flex flex-col items-center">
                            <div className="w-3 h-3 rounded-full mt-1" style={{ background: r.color }} />
                            <div className="w-0.5 flex-1 mt-1" style={{ background: `${r.color}30` }} />
                          </div>
                          <div className="flex-1 pb-3">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ background: `${r.color}15`, color: r.color }}>{r.type}</span>
                              <span className="text-xs" style={{ color: '#4A6480' }}>{r.date}</span>
                            </div>
                            <p className="text-sm font-semibold text-white">{r.title}</p>
                            <p className="text-xs mt-1" style={{ color: '#7B9BB8' }}>{r.notes}</p>
                            <p className="text-xs mt-1" style={{ color: '#4A6480' }}>By {r.doctor}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </Section>

                  {/* Prescriptions */}
                  <Section title="Active Prescriptions" icon={Pill} color={GREEN}>
                    <div className="overflow-x-auto">
                      <table className="mqx-table text-xs">
                        <thead><tr><th>Medication</th><th>Dosage</th><th>Duration</th><th>Status</th></tr></thead>
                        <tbody>
                          {prescriptions.map((rx, i) => (
                            <tr key={i}>
                              <td className="font-medium text-white">{rx.med}</td>
                              <td>{rx.dose}</td>
                              <td>{rx.dur}</td>
                              <td><span className={rx.status === 'Active' ? 'badge-active' : 'badge-discharged'}>{rx.status}</span></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </Section>

                  {/* Recent Vitals */}
                  {vitals.length > 0 && (
                    <Section title="Recent Vital Recordings" icon={Activity} color={AMBER}>
                      <div className="overflow-x-auto">
                        <table className="mqx-table text-xs">
                          <thead><tr><th>Time</th><th>HR</th><th>BP</th><th>SpO2</th><th>Temp</th><th>NEWS2</th><th>Status</th></tr></thead>
                          <tbody>
                            {vitals.slice(0, 5).map(v => (
                              <tr key={v.id}>
                                <td>{v.recorded_at?.slice(0,16).replace('T',' ')}</td>
                                <td>{v.heart_rate}</td>
                                <td>{v.bp_systolic}/{v.bp_diastolic}</td>
                                <td>{v.spo2}%</td>
                                <td>{v.temperature}°C</td>
                                <td>{v.news2_score}</td>
                                <td><span className={v.status === 'Critical' ? 'badge-critical' : v.status === 'Warning' ? 'badge-warning' : 'badge-active'}>{v.status}</span></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </Section>
                  )}

                  {/* Diagnosis Notes */}
                  <Section title="Diagnosis & Notes" icon={ClipboardList} color={PURPLE}>
                    <div className="space-y-2">
                      {[
                        { label: 'Primary Diagnosis', val: selected.diagnosis || 'Not specified' },
                        { label: 'Attending Doctor', val: selected.doctor || 'Not assigned' },
                        { label: 'Ward / Bed', val: `${selected.ward || '—'} / Bed ${selected.bed || '—'}` },
                        { label: 'Admission Date', val: selected.admission_date?.slice(0,10) || '—' },
                        { label: 'Clinical Notes', val: `Patient admitted with ${selected.diagnosis || 'condition'}. Currently ${selected.status?.toLowerCase() || 'under observation'}. Monitoring ongoing.` },
                      ].map(({ label, val }) => (
                        <div key={label} className="flex gap-3 p-2 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)' }}>
                          <span className="text-xs w-36 flex-shrink-0 font-medium" style={{ color: '#7B9BB8' }}>{label}</span>
                          <span className="text-xs text-white">{val}</span>
                        </div>
                      ))}
                    </div>
                  </Section>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
