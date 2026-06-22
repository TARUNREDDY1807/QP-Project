import React, { useState, useEffect, useRef } from 'react'
import { FlaskConical, Upload, Search, Download, CheckCircle, Clock, AlertTriangle, Beaker, Eye, RefreshCw } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'

const CYAN='#00D4FF', GREEN='#00E676', AMBER='#FFB300', RED='#FF3D57', PURPLE='#7B2FBE', BLUE='#0066FF'
const PIE_CLR = [CYAN, GREEN, AMBER, RED, PURPLE]

const MOCK_REPORTS = [
  { id: 1, pid: 12, patient: 'Rajesh Kumar', type: 'Blood Test', test: 'Complete Blood Count (CBC)', date: '2026-06-20', status: 'Ready', doctor: 'Dr. Arjun Sharma', values: { HGB: '13.2 g/dL', WBC: '7.4 K/µL', PLT: '220 K/µL', RBC: '4.5 M/µL' }, flag: 'Normal' },
  { id: 2, pid: 5,  patient: 'Priya Nair',   type: 'Urine Test', test: 'Urine Routine & Microscopy', date: '2026-06-19', status: 'Ready', doctor: 'Dr. Priya Mehta', values: { Color: 'Pale Yellow', pH: '6.0', Protein: 'Negative', Glucose: 'Negative' }, flag: 'Normal' },
  { id: 3, pid: 8,  patient: 'Anand Singh',  type: 'Scan',       test: 'Chest X-Ray',               date: '2026-06-18', status: 'Ready', doctor: 'Dr. Rahul Verma', values: { Finding: 'Mild Consolidation', Lung: 'Bilateral', Heart: 'Normal Size' }, flag: 'Abnormal' },
  { id: 4, pid: 15, patient: 'Kavita Rao',   type: 'Blood Test', test: 'Lipid Profile',             date: '2026-06-17', status: 'Ready', doctor: 'Dr. Anjali Nair', values: { Total: '245 mg/dL', LDL: '165 mg/dL', HDL: '38 mg/dL', TG: '210 mg/dL' }, flag: 'High Risk' },
  { id: 5, pid: 3,  patient: 'Ramesh Gupta', type: 'Blood Test', test: 'HbA1c (Diabetes)',          date: '2026-06-16', status: 'Ready', doctor: 'Dr. Suresh Iyer', values: { HbA1c: '8.4%', Glucose: '182 mg/dL', Status: 'Uncontrolled' }, flag: 'Abnormal' },
  { id: 6, pid: 22, patient: 'Sunita Devi',  type: 'Scan',       test: 'MRI Brain',                 date: '2026-06-15', status: 'Pending', doctor: 'Dr. Kavita Reddy', values: {}, flag: 'Pending' },
  { id: 7, pid: 7,  patient: 'Mohan Lal',    type: 'Urine Test', test: 'Culture & Sensitivity',    date: '2026-06-14', status: 'Ready', doctor: 'Dr. Ramesh Gupta', values: { Organism: 'E. coli', Sensitivity: 'Ciprofloxacin', Count: '>100,000' }, flag: 'Abnormal' },
  { id: 8, pid: 31, patient: 'Nisha Sharma', type: 'Blood Test', test: 'Thyroid Function (TFT)',    date: '2026-06-13', status: 'Ready', doctor: 'Dr. Sunita Singh', values: { TSH: '6.8 µIU/mL', T3: '1.2 ng/mL', T4: '7.8 µg/dL' }, flag: 'Abnormal' },
]

const TYPE_COLORS = { 'Blood Test': CYAN, 'Urine Test': GREEN, 'Scan': AMBER }
const FLAG_BADGE = { Normal: 'badge-active', Abnormal: 'badge-critical', 'High Risk': 'badge-warning', Pending: 'badge-discharged' }

const statsData = [
  { name: 'Blood Tests', count: 42 },
  { name: 'Urine Tests', count: 18 },
  { name: 'Scans', count: 27 },
  { name: 'Cultures', count: 11 },
  { name: 'Other', count: 9 },
]

const trendData = [
  { month: 'Jan', reports: 38 }, { month: 'Feb', reports: 45 }, { month: 'Mar', reports: 52 },
  { month: 'Apr', reports: 61 }, { month: 'May', reports: 57 }, { month: 'Jun', reports: 73 },
]

export default function LabReports() {
  const [filter, setFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [showUpload, setShowUpload] = useState(false)
  const [uploaded, setUploaded] = useState([])
  const fileRef = useRef()

  const TYPES = ['All', 'Blood Test', 'Urine Test', 'Scan']
  const filtered = MOCK_REPORTS.filter(r =>
    (filter === 'All' || r.type === filter) &&
    (r.patient.toLowerCase().includes(search.toLowerCase()) || r.test.toLowerCase().includes(search.toLowerCase()))
  )

  const summaryCards = [
    { label: 'Total Reports', val: MOCK_REPORTS.length + uploaded.length, color: CYAN, icon: Beaker },
    { label: 'Ready', val: MOCK_REPORTS.filter(r => r.status === 'Ready').length, color: GREEN, icon: CheckCircle },
    { label: 'Pending', val: MOCK_REPORTS.filter(r => r.status === 'Pending').length + 2, color: AMBER, icon: Clock },
    { label: 'Abnormal Flags', val: MOCK_REPORTS.filter(r => r.flag !== 'Normal' && r.flag !== 'Pending').length, color: RED, icon: AlertTriangle },
  ]

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <FlaskConical className="w-6 h-6" style={{ color: CYAN }} /> Lab Reports
          </h2>
          <p className="text-sm mt-1" style={{ color: '#7B9BB8' }}>Blood tests · Urine tests · Scans · Lab result management</p>
        </div>
        <button onClick={() => setShowUpload(true)} className="btn-cyan flex items-center gap-2">
          <Upload className="w-4 h-4" /> Upload Report
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 stagger-children">
        {summaryCards.map(c => (
          <div key={c.label} className="stat-card">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider" style={{ color: '#7B9BB8' }}>{c.label}</p>
                <p className="text-3xl font-bold mt-1" style={{ color: c.color }}>{c.val}</p>
              </div>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${c.color}18` }}>
                <c.icon className="w-5 h-5" style={{ color: c.color }} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass p-5">
          <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">Reports by Type</h3>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={statsData} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={70} innerRadius={35}
                   label={({ name, percent }) => `${name.split(' ')[0]} ${(percent*100).toFixed(0)}%`} labelLine={false}>
                {statsData.map((_, i) => <Cell key={i} fill={PIE_CLR[i]} />)}
              </Pie>
              <Tooltip contentStyle={{ background: '#0D1B2E', border: `1px solid ${CYAN}`, borderRadius: 8 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="glass p-5">
          <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">Monthly Report Trend</h3>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={trendData} barSize={28}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(123,155,184,0.1)" />
              <XAxis dataKey="month" stroke="#4A6480" tick={{ fill: '#7B9BB8', fontSize: 11 }} />
              <YAxis stroke="#4A6480" tick={{ fill: '#7B9BB8', fontSize: 11 }} />
              <Tooltip contentStyle={{ background: '#0D1B2E', border: `1px solid ${CYAN}`, borderRadius: 8 }} />
              <Bar dataKey="reports" fill={CYAN} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Filters */}
      <div className="glass p-4 flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2 flex-1 min-w-48">
          <Search className="w-4 h-4" style={{ color: '#7B9BB8' }} />
          <input className="input-field" placeholder="Search patient or test…"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="flex gap-2">
          {TYPES.map(t => (
            <button key={t} onClick={() => setFilter(t)}
              className={filter === t ? 'btn-cyan text-xs px-3 py-1.5' : 'btn-ghost text-xs px-3 py-1.5'}>
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Reports Table */}
      <div className="glass overflow-x-auto">
        <table className="mqx-table">
          <thead><tr><th>Patient</th><th>Test</th><th>Type</th><th>Date</th><th>Doctor</th><th>Flag</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {filtered.map(r => (
              <tr key={r.id} className="cursor-pointer" onClick={() => setSelected(r)}>
                <td>
                  <div className="font-medium text-white">{r.patient}</div>
                  <div className="text-xs" style={{ color: '#4A6480' }}>PID #{r.pid}</div>
                </td>
                <td className="text-sm">{r.test}</td>
                <td>
                  <span className="px-2 py-0.5 rounded-full text-xs font-medium"
                        style={{ background: `${TYPE_COLORS[r.type]}15`, color: TYPE_COLORS[r.type] }}>
                    {r.type}
                  </span>
                </td>
                <td className="text-sm" style={{ color: '#7B9BB8' }}>{r.date}</td>
                <td className="text-sm">{r.doctor}</td>
                <td><span className={FLAG_BADGE[r.flag]}>{r.flag}</span></td>
                <td><span className={r.status === 'Ready' ? 'badge-active' : 'badge-warning'}>{r.status}</span></td>
                <td onClick={e => e.stopPropagation()}>
                  <button onClick={() => setSelected(r)} className="btn-ghost px-2 py-1 text-xs flex items-center gap-1">
                    <Eye className="w-3 h-3" /> View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Report Detail Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="glass w-full max-w-lg animate-scale-in" style={{ border: `1px solid ${CYAN}30` }}>
            <div className="p-5 border-b flex items-center justify-between" style={{ borderColor: 'rgba(0,212,255,0.1)' }}>
              <div>
                <h3 className="font-bold text-white">{selected.test}</h3>
                <p className="text-xs mt-0.5" style={{ color: '#7B9BB8' }}>{selected.patient} · {selected.date}</p>
              </div>
              <button onClick={() => setSelected(null)} className="btn-ghost p-1.5">✕</button>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-2">
                {[['Type', selected.type], ['Doctor', selected.doctor], ['Status', selected.status], ['Flag', selected.flag]].map(([k, v]) => (
                  <div key={k} className="p-3 rounded-xl" style={{ background: 'rgba(0,212,255,0.04)' }}>
                    <p className="text-xs" style={{ color: '#7B9BB8' }}>{k}</p>
                    <p className="text-sm font-semibold text-white mt-0.5">{v}</p>
                  </div>
                ))}
              </div>
              {Object.keys(selected.values).length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: '#7B9BB8' }}>Results</p>
                  <div className="space-y-1">
                    {Object.entries(selected.values).map(([k, v]) => (
                      <div key={k} className="flex justify-between px-3 py-2 rounded-lg text-sm" style={{ background: 'rgba(255,255,255,0.03)' }}>
                        <span style={{ color: '#7B9BB8' }}>{k}</span>
                        <span className="font-medium text-white">{v}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="flex gap-2 pt-2">
                <button className="btn-cyan flex-1 flex items-center justify-center gap-2">
                  <Download className="w-4 h-4" /> Download PDF
                </button>
                <button onClick={() => setSelected(null)} className="btn-ghost flex-1">Close</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      {showUpload && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="glass w-full max-w-md animate-scale-in">
            <div className="p-5 border-b flex items-center justify-between" style={{ borderColor: 'rgba(0,212,255,0.1)' }}>
              <h3 className="font-bold text-white">Upload Lab Report</h3>
              <button onClick={() => setShowUpload(false)} className="btn-ghost p-1.5">✕</button>
            </div>
            <div className="p-5 space-y-4">
              {[['Patient ID', 'number', 'pid'], ['Test Name', 'text', 'test'], ['Report Type', 'text', 'type']].map(([l, t, k]) => (
                <div key={k}>
                  <label className="text-xs font-semibold mb-1 block uppercase tracking-wider" style={{ color: '#7B9BB8' }}>{l}</label>
                  <input type={t} className="input-field" placeholder={`Enter ${l.toLowerCase()}`} />
                </div>
              ))}
              <div className="border-2 border-dashed rounded-xl p-8 text-center cursor-pointer"
                   style={{ borderColor: 'rgba(0,212,255,0.2)' }}
                   onClick={() => fileRef.current?.click()}>
                <Upload className="w-8 h-8 mx-auto mb-2" style={{ color: '#4A6480' }} />
                <p className="text-sm" style={{ color: '#7B9BB8' }}>Click to upload or drag & drop</p>
                <p className="text-xs mt-1" style={{ color: '#4A6480' }}>PDF, JPG, PNG supported</p>
                <input ref={fileRef} type="file" className="hidden" onChange={e => {
                  if (e.target.files[0]) {
                    setUploaded(u => [...u, { name: e.target.files[0].name, date: new Date().toISOString().slice(0,10) }])
                    setShowUpload(false)
                  }
                }} />
              </div>
              <div className="flex gap-2">
                <button onClick={() => setShowUpload(false)} className="btn-cyan flex-1">Upload</button>
                <button onClick={() => setShowUpload(false)} className="btn-ghost flex-1">Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
