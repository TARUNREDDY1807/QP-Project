import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { Stethoscope, Users, AlertTriangle, Calendar, Clipboard, TrendingUp, RefreshCw, ChevronRight, CheckCircle, Clock } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts'

const api = axios.create({ baseURL: '/api' })
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('mqx_token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

const CYAN = '#00D4FF', GREEN = '#00E676', AMBER = '#FFB300', RED = '#FF3D57', BLUE = '#0066FF', PURPLE = '#7B2FBE'

export default function DoctorDashboard({ user }) {
  const [doctors, setDoctors] = useState([])
  const [selectedDocId, setSelectedDocId] = useState(null)
  const [patients, setPatients] = useState([])
  const [loading, setLoading] = useState(false)
  const [appointments, setAppointments] = useState([])
  const [stats, setStats] = useState({ total: 0, critical: 0, appointments: 0, reviews: 0 })

  // Load doctors
  useEffect(() => {
    api.get('/doctors')
      .then(r => {
        setDoctors(r.data)
        // If logged in user is a doctor, select them, otherwise select first doctor
        const docUser = r.data.find(d => d.name.toLowerCase().includes(user?.name?.toLowerCase() || ''))
        if (docUser) {
          setSelectedDocId(docUser.id)
        } else if (r.data.length > 0) {
          setSelectedDocId(r.data[0].id)
        }
      })
      .catch(() => {})
  }, [user])

  // Load doctor details and patients
  useEffect(() => {
    if (!selectedDocId) return
    setLoading(true)
    
    // Fetch patients and filter by assigned doctor
    api.get('/patients', { params: { size: 100 } })
      .then(r => {
        const docPats = r.data.patients.filter(p => p.doctor && p.doctor.toLowerCase().includes(
          doctors.find(d => d.id === selectedDocId)?.name.toLowerCase() || ''
        ))
        setPatients(docPats)
        
        const criticalCount = docPats.filter(p => p.status === 'Critical').length
        setStats(prev => ({
          ...prev,
          total: docPats.length,
          critical: criticalCount,
          reviews: Math.round(docPats.length * 0.4)
        }))
      })
      .catch(() => {})
      .finally(() => setLoading(false))

    // Generate dummy appointments/schedule
    setAppointments([
      { id: 1, patient: 'Amit Sharma', time: '09:30 AM', reason: 'Post-Op Review', status: 'Completed' },
      { id: 2, patient: 'Rajesh Kumar', time: '10:45 AM', reason: 'High Vitals Check', status: 'Scheduled' },
      { id: 3, patient: 'Priya Nair', time: '11:30 AM', reason: 'Routine consultation', status: 'Scheduled' },
      { id: 4, patient: 'Kavita Rao', time: '02:00 PM', reason: 'Lab report review', status: 'Scheduled' },
      { id: 5, patient: 'Anand Singh', time: '03:30 PM', reason: 'Discharge assessment', status: 'Scheduled' },
    ])
    
    setStats(prev => ({
      ...prev,
      appointments: 5
    }))
  }, [selectedDocId, doctors])

  const workloadData = [
    { subject: 'Wards Round', A: 80, fullMark: 100 },
    { subject: 'Consultations', A: 90, fullMark: 100 },
    { subject: 'Surgeries', A: 50, fullMark: 100 },
    { subject: 'Admin/Reports', A: 60, fullMark: 100 },
    { subject: 'On-Call Emergencies', A: 75, fullMark: 100 },
  ]

  const selectedDoc = doctors.find(d => d.id === selectedDocId)

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Stethoscope className="w-6 h-6" style={{ color: CYAN }} /> Doctor Workspace & Dashboard
          </h2>
          <p className="text-sm mt-1" style={{ color: '#7B9BB8' }}>
            {selectedDoc ? `${selectedDoc.name} · ${selectedDoc.specialization}` : 'Loading profile...'}
          </p>
        </div>
        
        {/* Doctor Selector for demo/multi-tenant purposes */}
        <div className="flex items-center gap-2">
          <span className="text-xs" style={{ color: '#7B9BB8' }}>Select Doctor Profile:</span>
          <select 
            className="input-field w-52 text-xs py-1.5"
            value={selectedDocId || ''} 
            onChange={e => setSelectedDocId(Number(e.target.value))}
          >
            {doctors.map(d => (
              <option key={d.id} value={d.id}>{d.name} ({d.specialization})</option>
            ))}
          </select>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Assigned Patients', val: stats.total, color: CYAN, icon: Users, sub: 'Active in Wards' },
          { label: 'Critical Cases', val: stats.critical, color: RED, icon: AlertTriangle, sub: 'Immediate attention' },
          { label: 'Today Appointments', val: stats.appointments, color: GREEN, icon: Calendar, sub: '2 completed' },
          { label: 'Pending Reviews', val: stats.reviews, color: AMBER, icon: Clipboard, sub: 'Lab reports/Vitals' }
        ].map(card => (
          <div key={card.label} className="stat-card">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#7B9BB8' }}>{card.label}</p>
                <p className="text-3xl font-bold mt-1" style={{ color: card.color }}>{card.val}</p>
                <p className="text-xs mt-1" style={{ color: '#4A6480' }}>{card.sub}</p>
              </div>
              <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: `${card.color}15` }}>
                <card.icon className="w-5 h-5" style={{ color: card.color }} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        
        {/* Left Col: Patient List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="glass p-5">
            <h3 className="font-semibold text-white mb-3 text-sm uppercase tracking-wider flex items-center justify-between">
              <span>Assigned Patients Registry ({patients.length})</span>
              <span className="text-xs" style={{ color: '#4A6480' }}>Updated just now</span>
            </h3>
            
            {loading ? (
              <div className="py-10 text-center text-sm" style={{ color: '#7B9BB8' }}>
                <RefreshCw className="w-6 h-6 mx-auto mb-2 animate-spin" style={{ color: CYAN }} /> Loading patients...
              </div>
            ) : patients.length === 0 ? (
              <div className="py-10 text-center text-sm" style={{ color: '#4A6480' }}>
                No active patients assigned to this physician.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="mqx-table text-xs">
                  <thead>
                    <tr>
                      <th>Patient Details</th>
                      <th>Diagnosis</th>
                      <th>Ward & Bed</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {patients.map(p => (
                      <tr key={p.id}>
                        <td>
                          <div className="font-medium text-white">{p.name}</div>
                          <div className="text-[10px]" style={{ color: '#7B9BB8' }}>Age {p.age} · {p.gender} · #{p.id}</div>
                        </td>
                        <td>{p.diagnosis || '—'}</td>
                        <td>{p.ward || '—'} / Bed {p.bed || '—'}</td>
                        <td>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            p.status === 'Critical' ? 'badge-critical animate-pulse' :
                            p.status === 'Active' ? 'badge-active' : 'badge-discharged'
                          }`}>{p.status}</span>
                        </td>
                        <td>
                          <button className="btn-ghost px-2 py-1 text-[10px] flex items-center gap-0.5">
                            Details <ChevronRight className="w-3 h-3" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Clinical Decision Support / Clinical Recommendations */}
          <div className="glass p-5" style={{ border: `1px solid ${PURPLE}25` }}>
            <h3 className="font-semibold text-white mb-3 text-sm uppercase tracking-wider flex items-center gap-2">
              <TrendingUp className="w-4 h-4" style={{ color: PURPLE }} /> AI-Powered Clinical Recommendations Panel
            </h3>
            <div className="space-y-3">
              {[
                { title: 'Cardiomegaly Risk Detected', level: 'High', patient: 'Rajesh Kumar', details: 'Vitals trigger ECG review. Advise scheduling echocardiogram within 24 hours.', action: 'Approve Protocol', color: RED },
                { title: 'HbA1c Target Uncontrolled', level: 'Medium', patient: 'Ramesh Gupta', details: 'HbA1c at 8.4%. Consider titrating Metformin dosage or adjusting dietary protocol.', action: 'Adjust Dosage', color: AMBER },
                { title: 'Electrolyte Restoration Complete', level: 'Low', patient: 'Priya Nair', details: 'Lab results confirm Potassium normal. Discontinue saline IV infusion.', action: 'Review Discharge', color: GREEN }
              ].map((rec, i) => (
                <div key={i} className="p-3.5 rounded-xl border flex items-start gap-3" style={{ background: `${rec.color}05`, borderColor: `${rec.color}20` }}>
                  <div className="w-2 h-2 rounded-full mt-1.5" style={{ background: rec.color }} />
                  <div className="flex-1">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-semibold text-white">{rec.title}</span>
                      <span className="text-[10px] font-bold uppercase" style={{ color: rec.color }}>{rec.level} Priority</span>
                    </div>
                    <p className="text-[10px] mt-0.5 font-medium" style={{ color: '#7B9BB8' }}>Patient: {rec.patient}</p>
                    <p className="text-xs mt-1" style={{ color: '#7B9BB8' }}>{rec.details}</p>
                    <div className="flex gap-2 mt-3">
                      <button className="btn-cyan text-[10px] px-2.5 py-1">{rec.action}</button>
                      <button className="btn-ghost text-[10px] px-2.5 py-1">Ignore</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Col: Schedule & Radar Chart */}
        <div className="space-y-4">
          {/* Workload Allocation Chart */}
          <div className="glass p-5">
            <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">Physician Workload Allocation</h3>
            <ResponsiveContainer width="100%" height={180}>
              <RadarChart cx="50%" cy="50%" radius="70%" data={workloadData}>
                <PolarGrid stroke="rgba(255,255,255,0.08)" />
                <PolarAngleAxis dataKey="subject" stroke="#7B9BB8" tick={{ fontSize: 9 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#4A6480" tick={{ fontSize: 8 }} />
                <Radar name={selectedDoc?.name || 'Doctor'} dataKey="A" stroke={CYAN} fill={CYAN} fillOpacity={0.25} />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          {/* Schedule / Consultations */}
          <div className="glass p-5">
            <h3 className="font-semibold text-white mb-3 text-sm uppercase tracking-wider flex items-center gap-2">
              <Clock className="w-4 h-4 text-green-400" /> Today\'s Schedule
            </h3>
            <div className="space-y-2.5">
              {appointments.map(app => (
                <div key={app.id} className="flex items-center justify-between p-2.5 rounded-xl transition-all hover:bg-white/5 border border-white/5">
                  <div className="flex items-center gap-2.5">
                    <div className="text-[10px] font-bold px-2 py-1 rounded bg-white/5" style={{ color: CYAN }}>{app.time}</div>
                    <div>
                      <div className="text-xs font-semibold text-white">{app.patient}</div>
                      <div className="text-[9px]" style={{ color: '#7B9BB8' }}>{app.reason}</div>
                    </div>
                  </div>
                  <div>
                    {app.status === 'Completed' ? (
                      <span className="badge-active text-[8px] px-1.5 py-0.5"><CheckCircle className="w-2.5 h-2.5 inline mr-0.5" /> Done</span>
                    ) : (
                      <span className="badge-warning text-[8px] px-1.5 py-0.5">Pending</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  )
}
