import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { Brain, AlertTriangle, CheckCircle, Stethoscope, User, Search, RefreshCw, TrendingUp, Pill, Calendar, ChevronRight, Shield } from 'lucide-react'

const api = axios.create({ baseURL: '/api' })
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('mqx_token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

const CYAN='#00D4FF', GREEN='#00E676', AMBER='#FFB300', RED='#FF3D57', PURPLE='#7B2FBE', BLUE='#0066FF'

function riskColor(level) {
  return level === 'High' ? RED : level === 'Medium' ? AMBER : GREEN
}

function genRecommendations(patient, riskLevel, vitals) {
  const recs = []
  if (riskLevel === 'High') {
    recs.push({ cat: 'Immediate', icon: AlertTriangle, color: RED, title: 'Emergency Monitoring Required', detail: 'Patient classified as HIGH RISK. Continuous vital sign monitoring every 30 minutes. Alert on-call physician immediately.' })
    recs.push({ cat: 'Treatment', icon: Stethoscope, color: RED, title: 'Escalate Care Level', detail: 'Consider ICU transfer. Review current medications for contraindications. Prepare emergency intervention protocol.' })
  }
  if (patient?.diagnosis?.toLowerCase().includes('diabetes')) {
    recs.push({ cat: 'Medication', icon: Pill, color: AMBER, title: 'Glycemic Control Protocol', detail: 'Monitor blood glucose every 4 hours. Adjust insulin dosing per sliding scale. Target glucose: 140–180 mg/dL.' })
    recs.push({ cat: 'Diet', icon: CheckCircle, color: GREEN, title: 'Diabetic Meal Plan', detail: 'Low-carbohydrate diet. Avoid sugar-sweetened beverages. Consult dietician within 24 hours.' })
  }
  if (patient?.diagnosis?.toLowerCase().includes('hypertension')) {
    recs.push({ cat: 'Medication', icon: Pill, color: AMBER, title: 'Antihypertensive Adjustment', detail: 'Review current antihypertensive regimen. Consider adding Amlodipine 5mg if systolic > 160 mmHg persistently.' })
    recs.push({ cat: 'Monitoring', icon: TrendingUp, color: CYAN, title: 'BP Monitoring Schedule', detail: 'Monitor BP every 2 hours. Target: < 140/90 mmHg. Document all readings in patient chart.' })
  }
  if (patient?.diagnosis?.toLowerCase().includes('heart') || patient?.diagnosis?.toLowerCase().includes('cardiac')) {
    recs.push({ cat: 'Cardiology', icon: Shield, color: PURPLE, title: 'Cardiac Protocol', detail: 'Continuous ECG monitoring. Troponin levels every 6h. Cardiology consult within 12 hours. Bed rest enforced.' })
  }
  // Default recommendations
  recs.push({ cat: 'Follow-up', icon: Calendar, color: BLUE, title: 'Follow-up Consultation', detail: `Schedule follow-up in ${riskLevel === 'High' ? '24 hours' : riskLevel === 'Medium' ? '3 days' : '1 week'}. Review treatment response and update care plan accordingly.` })
  recs.push({ cat: 'Nursing', icon: User, color: GREEN, title: 'Nursing Care Instructions', detail: 'Ensure patient comfort. Provide patient education regarding diagnosis. Document any changes in condition promptly.' })
  return recs
}

export default function ClinicalRecommendations() {
  const [patients, setPatients] = useState([])
  const [selected, setSelected] = useState(null)
  const [predResult, setPredResult] = useState(null)
  const [vitals, setVitals] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  useEffect(() => {
    api.get('/patients', { params: { size: 60 } }).then(r => setPatients(r.data.patients)).catch(() => {})
  }, [])

  const loadPatient = async (p) => {
    setSelected(p); setLoading(true); setPredResult(null)
    try {
      const [vRes] = await Promise.all([api.get(`/patients/${p.id}/vitals`)])
      const v = vRes.data
      setVitals(v)
      if (v.length > 0) {
        const latest = v[0]
        const pred = await api.post('/analytics/predict', {
          age: p.age, heart_rate: latest.heart_rate, bp_systolic: latest.bp_systolic,
          bp_diastolic: latest.bp_diastolic, blood_sugar: latest.blood_sugar,
          temperature: latest.temperature, spo2: latest.spo2,
          respiratory_rate: latest.respiratory_rate, diagnosis: p.diagnosis || ''
        })
        setPredResult(pred.data)
      } else {
        const pred = await api.post('/analytics/predict', {
          age: p.age, heart_rate: 80, bp_systolic: 125, bp_diastolic: 82,
          blood_sugar: 110, temperature: 37.1, spo2: 97, respiratory_rate: 16,
          diagnosis: p.diagnosis || ''
        })
        setPredResult(pred.data)
      }
    } catch { } finally { setLoading(false) }
  }

  const filtered = patients.filter(p =>
    p.name?.toLowerCase().includes(search.toLowerCase()) ||
    p.diagnosis?.toLowerCase().includes(search.toLowerCase())
  )

  const recs = selected && predResult ? genRecommendations(selected, predResult.risk_level, vitals) : []
  const rc = predResult ? riskColor(predResult.risk_level) : CYAN

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Brain className="w-6 h-6" style={{ color: CYAN }} /> Clinical Recommendations
        </h2>
        <p className="text-sm mt-1" style={{ color: '#7B9BB8' }}>AI-generated treatment suggestions · Risk-based recommendations · Doctor decision support</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Patient List */}
        <div className="glass p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4" style={{ color: '#7B9BB8' }} />
            <input className="input-field text-sm" placeholder="Search patient…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="space-y-1 max-h-[62vh] overflow-y-auto">
            {filtered.slice(0, 30).map(p => (
              <button key={p.id} onClick={() => loadPatient(p)}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-sm transition-all ${selected?.id === p.id ? 'border' : 'hover:bg-white/5'}`}
                style={selected?.id === p.id ? { background: `${CYAN}12`, borderColor: `${CYAN}40` } : {}}>
                <div className="font-medium text-white text-xs">{p.name}</div>
                <div className="text-xs mt-0.5" style={{ color: '#4A6480' }}>
                  Age {p.age} · {p.diagnosis?.slice(0, 20) || 'No diagnosis'}
                </div>
                <span className={`text-xs ${p.status === 'Critical' ? 'badge-critical' : p.status === 'Active' ? 'badge-active' : 'badge-discharged'} mt-1`}>{p.status}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Recommendations Panel */}
        <div className="lg:col-span-2 space-y-4">
          {!selected ? (
            <div className="glass p-16 text-center" style={{ color: '#4A6480' }}>
              <Brain className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">Select a patient to generate AI clinical recommendations</p>
            </div>
          ) : loading ? (
            <div className="glass p-16 text-center">
              <div className="w-8 h-8 border-2 rounded-full mx-auto mb-3 animate-spin" style={{ borderColor: `${CYAN}30`, borderTopColor: CYAN }} />
              <p className="text-sm" style={{ color: '#7B9BB8' }}>Analysing patient data with ML models…</p>
            </div>
          ) : (
            <>
              {/* Risk Header */}
              {predResult && (
                <div className="glass p-4 flex items-center gap-4" style={{ border: `1px solid ${rc}30` }}>
                  <div className="w-16 h-16 rounded-full flex flex-col items-center justify-center border-2 flex-shrink-0"
                       style={{ borderColor: rc, background: `${rc}12` }}>
                    <span className="text-xl font-black" style={{ color: rc }}>{predResult.risk_score}</span>
                    <span className="text-xs" style={{ color: '#7B9BB8' }}>score</span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-white">{selected.name}</h3>
                      <span className="text-sm font-bold px-2 py-0.5 rounded-full" style={{ background: `${rc}15`, color: rc }}>{predResult.risk_level} Risk</span>
                    </div>
                    <p className="text-xs mt-1" style={{ color: '#7B9BB8' }}>{selected.diagnosis} · Age {selected.age} · {selected.ward}</p>
                    {predResult.complications?.length > 0 && (
                      <p className="text-xs mt-1" style={{ color: AMBER }}>⚠ Predicted complications: {predResult.complications.slice(0,2).join(', ')}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-xs" style={{ color: '#4A6480' }}>ML Models</p>
                    {Object.entries(predResult.models || {}).map(([name, info]) => (
                      <p key={name} className="text-xs" style={{ color: '#7B9BB8' }}>
                        {name.split(' ')[0]}: <span className="font-semibold" style={{ color: CYAN }}>{info.prediction}</span>
                      </p>
                    ))}
                  </div>
                </div>
              )}

              {/* Decision Support Banner */}
              <div className="glass p-3 flex items-center gap-3" style={{ background: 'rgba(0,212,255,0.04)', border: `1px solid ${CYAN}20` }}>
                <Brain className="w-5 h-5 flex-shrink-0" style={{ color: CYAN }} />
                <p className="text-xs" style={{ color: '#7B9BB8' }}>
                  <span className="font-semibold" style={{ color: CYAN }}>AI Doctor Decision Support</span> · These recommendations are generated by ML risk models and clinical rules. Always verify with clinical judgment.
                </p>
              </div>

              {/* Recommendations */}
              <div className="space-y-3">
                {recs.map((rec, i) => (
                  <div key={i} className="glass p-4 flex gap-3 animate-fade-in"
                       style={{ border: `1px solid ${rec.color}20`, animationDelay: `${i * 0.07}s` }}>
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${rec.color}15` }}>
                      <rec.icon className="w-5 h-5" style={{ color: rec.color }} />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{ background: `${rec.color}15`, color: rec.color }}>{rec.cat}</span>
                        <span className="text-sm font-semibold text-white">{rec.title}</span>
                      </div>
                      <p className="text-xs" style={{ color: '#7B9BB8' }}>{rec.detail}</p>
                    </div>
                    <button className="text-xs px-2 py-1 rounded-lg flex-shrink-0 btn-ghost">Apply</button>
                  </div>
                ))}
              </div>

              {/* Follow-up Scheduler */}
              <div className="glass p-4" style={{ border: `1px solid ${BLUE}20` }}>
                <h4 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                  <Calendar className="w-4 h-4" style={{ color: BLUE }} /> Follow-up Schedule
                </h4>
                <div className="grid grid-cols-3 gap-3 text-center">
                  {['24 hrs', '72 hrs', '7 days'].map((t, i) => (
                    <div key={t} className="p-3 rounded-xl cursor-pointer transition-all hover:scale-105"
                         style={{ background: i === 0 && predResult?.risk_level === 'High' ? `${RED}15` : 'rgba(255,255,255,0.04)', border: `1px solid ${i === 0 && predResult?.risk_level === 'High' ? RED : 'rgba(255,255,255,0.08)'}` }}>
                      <p className="text-xs" style={{ color: '#7B9BB8' }}>Follow-up</p>
                      <p className="text-sm font-bold mt-0.5" style={{ color: i === 0 && predResult?.risk_level === 'High' ? RED : CYAN }}>{t}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
