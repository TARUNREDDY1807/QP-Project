import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { Users, Shield, Award, Calendar, Layers, Activity, Mail, Phone, Plus, Search, RefreshCw } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'

const api = axios.create({ baseURL: '/api' })
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('mqx_token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

const CYAN = '#00D4FF', GREEN = '#00E676', AMBER = '#FFB300', RED = '#FF3D57', BLUE = '#0066FF', PURPLE = '#7B2FBE'

export default function StaffDashboard() {
  const [doctors, setDoctors] = useState([])
  const [nurses, setNurses] = useState([])
  const [loading, setLoading] = useState(false)
  const [tab, setTab] = useState('doctors') // 'doctors' | 'nurses' | 'shifts' | 'metrics'
  const [search, setSearch] = useState('')

  const loadStaff = async () => {
    setLoading(true)
    try {
      const [docRes, nurseRes] = await Promise.all([
        api.get('/doctors'),
        api.get('/nurses')
      ])
      setDoctors(docRes.data)
      setNurses(nurseRes.data)
    } catch {}
    finally { setLoading(false) }
  }

  useEffect(() => {
    loadStaff()
  }, [])

  const filteredDocs = doctors.filter(d => 
    d.name.toLowerCase().includes(search.toLowerCase()) || 
    d.specialization.toLowerCase().includes(search.toLowerCase())
  )

  const filteredNurses = nurses.filter(n => 
    n.name.toLowerCase().includes(search.toLowerCase()) || 
    n.department.toLowerCase().includes(search.toLowerCase())
  )

  // Dummy performance metrics data
  const performanceData = [
    { name: 'Dr. Arjun', rating: 96, patients: 45, compliance: 98 },
    { name: 'Dr. Priya', rating: 94, patients: 38, compliance: 95 },
    { name: 'Dr. Rahul', rating: 88, patients: 29, compliance: 92 },
    { name: 'Dr. Anjali', rating: 92, patients: 41, compliance: 97 },
    { name: 'Nurse Sarah', rating: 98, patients: 62, compliance: 99 },
    { name: 'Nurse David', rating: 95, patients: 54, compliance: 96 },
  ]

  // Dummy shifts data
  const shifts = [
    { id: 1, staff: 'Dr. Arjun Sharma', role: 'Doctor', dept: 'Cardiology', shift: 'Morning (08:00 - 16:00)', ward: 'ICU' },
    { id: 2, staff: 'Dr. Priya Mehta', role: 'Doctor', dept: 'Pediatrics', shift: 'Evening (16:00 - 24:00)', ward: 'Pediatric General' },
    { id: 3, staff: 'Dr. Rahul Verma', role: 'Doctor', dept: 'General Medicine', shift: 'Night (24:00 - 08:00)', ward: 'General Ward B' },
    { id: 4, staff: 'Nurse Sarah Jenkins', role: 'Nurse', dept: 'ICU / Critical Care', shift: 'Morning (08:00 - 16:00)', ward: 'ICU' },
    { id: 5, staff: 'Nurse David Miller', role: 'Nurse', dept: 'Emergency', shift: 'Night (24:00 - 08:00)', ward: 'Emergency Ward' },
  ]

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Title */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Users className="w-6 h-6" style={{ color: CYAN }} /> Hospital Staff Management
          </h2>
          <p className="text-sm mt-1" style={{ color: '#7B9BB8' }}>Physician Workloads · Nurse Duty Shifts · Department Allocations · Performance Ratings</p>
        </div>
        <button onClick={loadStaff} className="btn-ghost flex items-center gap-2 text-sm">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'doctors', label: 'Physicians Registry', count: doctors.length },
          { id: 'nurses', label: 'Nursing Staff', count: nurses.length },
          { id: 'shifts', label: 'Duty Shifts & Allocation', count: shifts.length },
          { id: 'metrics', label: 'Performance Metrics', count: null }
        ].map(t => (
          <button key={t.id} onClick={() => { setTab(t.id); setSearch('') }}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium transition-all ${tab === t.id ? 'btn-cyan' : 'btn-ghost'}`}>
            {t.label} {t.count !== null && <span className="ml-1 opacity-70 text-xs">({t.count})</span>}
          </button>
        ))}
      </div>

      {/* Search Filter for registries */}
      {(tab === 'doctors' || tab === 'nurses') && (
        <div className="glass p-4 flex items-center gap-2">
          <Search className="w-4 h-4" style={{ color: '#7B9BB8' }} />
          <input className="input-field text-sm" placeholder={`Search staff member by name or specialty...`} 
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="glass p-12 text-center text-sm" style={{ color: '#7B9BB8' }}>
          <RefreshCw className="w-8 h-8 mx-auto mb-2 animate-spin" style={{ color: CYAN }} /> Loading staff details...
        </div>
      ) : (
        <>
          {/* Doctors Registry */}
          {tab === 'doctors' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDocs.map(doc => (
                <div key={doc.id} className="glass p-5 flex flex-col gap-4 border" style={{ borderColor: 'rgba(0,212,255,0.1)' }}>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white text-sm"
                        style={{ background: 'linear-gradient(135deg, #00D4FF, #0066FF)' }}>
                        {doc.name.replace('Dr. ', '').charAt(0)}
                      </div>
                      <div>
                        <h4 className="font-semibold text-white text-sm">{doc.name}</h4>
                        <span className="text-[10px] px-2 py-0.5 rounded-full font-medium" style={{ background: `${CYAN}15`, color: CYAN }}>{doc.specialization}</span>
                      </div>
                    </div>
                    <span className="badge-active text-[10px]">{doc.status}</span>
                  </div>

                  <div className="space-y-2 border-t pt-3" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
                    <div className="flex items-center gap-2 text-xs" style={{ color: '#7B9BB8' }}>
                      <Phone className="w-3.5 h-3.5" style={{ color: CYAN }} />
                      <span>{doc.phone}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs" style={{ color: '#7B9BB8' }}>
                      <Mail className="w-3.5 h-3.5" style={{ color: CYAN }} />
                      <span className="truncate">{doc.email}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Nurses Registry */}
          {tab === 'nurses' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredNurses.map(nurse => (
                <div key={nurse.id} className="glass p-5 flex flex-col gap-4 border" style={{ borderColor: 'rgba(0,230,118,0.1)' }}>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white text-sm"
                        style={{ background: 'linear-gradient(135deg, #00E676, #008855)' }}>
                        {nurse.name.charAt(0)}
                      </div>
                      <div>
                        <h4 className="font-semibold text-white text-sm">{nurse.name}</h4>
                        <span className="text-[10px] px-2 py-0.5 rounded-full font-medium" style={{ background: `${GREEN}15`, color: GREEN }}>{nurse.department}</span>
                      </div>
                    </div>
                    <span className="badge-active text-[10px]">{nurse.status}</span>
                  </div>

                  <div className="space-y-2 border-t pt-3" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
                    <div className="flex items-center gap-2 text-xs" style={{ color: '#7B9BB8' }}>
                      <Phone className="w-3.5 h-3.5" style={{ color: GREEN }} />
                      <span>{nurse.phone}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs" style={{ color: '#7B9BB8' }}>
                      <Mail className="w-3.5 h-3.5" style={{ color: GREEN }} />
                      <span className="truncate">{nurse.email}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Duty Shifts & Allocations */}
          {tab === 'shifts' && (
            <div className="glass overflow-x-auto">
              <table className="mqx-table text-xs">
                <thead>
                  <tr>
                    <th>Staff Name</th>
                    <th>Role</th>
                    <th>Department</th>
                    <th>Shift Hours</th>
                    <th>Allocated Ward</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {shifts.map(s => (
                    <tr key={s.id}>
                      <td className="font-semibold text-white">{s.staff}</td>
                      <td>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${s.role === 'Doctor' ? 'badge-active' : 'badge-warning'}`}>
                          {s.role}
                        </span>
                      </td>
                      <td>{s.dept}</td>
                      <td style={{ color: '#7B9BB8' }}>{s.shift}</td>
                      <td className="font-semibold" style={{ color: CYAN }}>{s.ward}</td>
                      <td><span className="badge-active">On Duty</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Performance Metrics */}
          {tab === 'metrics' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Performance Chart */}
                <div className="glass p-5">
                  <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">Overall Performance Score (%)</h3>
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={performanceData} barSize={24}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="name" stroke="#4A6480" tick={{ fill: '#7B9BB8', fontSize: 10 }} />
                      <YAxis domain={[80, 100]} stroke="#4A6480" tick={{ fill: '#7B9BB8', fontSize: 10 }} />
                      <Tooltip contentStyle={{ background: '#0D1B2E', border: `1px solid ${CYAN}`, borderRadius: 8 }} />
                      <Bar dataKey="rating" radius={[4, 4, 0, 0]}>
                        {performanceData.map((_, i) => <Cell key={i} fill={[CYAN, GREEN, AMBER, PURPLE, BLUE, RED][i % 6]} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Patient Loads Chart */}
                <div className="glass p-5">
                  <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">Weekly Patient Care Load</h3>
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={performanceData} barSize={24}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="name" stroke="#4A6480" tick={{ fill: '#7B9BB8', fontSize: 10 }} />
                      <YAxis stroke="#4A6480" tick={{ fill: '#7B9BB8', fontSize: 10 }} />
                      <Tooltip contentStyle={{ background: '#0D1B2E', border: `1px solid ${GREEN}`, borderRadius: 8 }} />
                      <Bar dataKey="patients" fill={GREEN} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Performance Table */}
              <div className="glass overflow-x-auto">
                <table className="mqx-table text-xs">
                  <thead>
                    <tr>
                      <th>Staff Name</th>
                      <th>Rating Score</th>
                      <th>Protocol Compliance</th>
                      <th>Monthly Patients Served</th>
                      <th>Recognition Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {performanceData.map((p, i) => (
                      <tr key={i}>
                        <td className="font-semibold text-white">{p.name}</td>
                        <td className="font-semibold font-mono text-sm" style={{ color: CYAN }}>{p.rating}%</td>
                        <td className="font-mono" style={{ color: GREEN }}>{p.compliance}%</td>
                        <td>{p.patients * 4}</td>
                        <td>
                          {p.rating >= 95 ? (
                            <span className="badge-active px-2 py-0.5 flex items-center gap-1 w-max">
                              <Award className="w-3.5 h-3.5 text-green-400" /> Star Performer
                            </span>
                          ) : (
                            <span className="badge-discharged px-2 py-0.5 w-max">Satisfactory</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
