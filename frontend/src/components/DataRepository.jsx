import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { Database, Server, HardDrive, Table, TrendingUp, RefreshCw, Layers, BarChart2, Cpu } from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell, LineChart, Line } from 'recharts'

const api = axios.create({ baseURL: '/api' })
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('mqx_token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

const CYAN='#00D4FF', GREEN='#00E676', AMBER='#FFB300', RED='#FF3D57', PURPLE='#7B2FBE', BLUE='#0066FF'

const DB_TABLES = [
  { name: 'patients', rows: 60, size: '2.4 MB', indexed: true, color: CYAN },
  { name: 'vitals', rows: 480, size: '8.1 MB', indexed: true, color: GREEN },
  { name: 'doctors', rows: 20, size: '0.8 MB', indexed: true, color: BLUE },
  { name: 'nurses', rows: 25, size: '0.9 MB', indexed: false, color: AMBER },
  { name: 'wards', rows: 10, size: '0.3 MB', indexed: true, color: PURPLE },
  { name: 'prescriptions', rows: 120, size: '1.8 MB', indexed: false, color: RED },
  { name: 'medical_records', rows: 60, size: '1.2 MB', indexed: true, color: CYAN },
  { name: 'emergency_alerts', rows: 17, size: '0.5 MB', indexed: true, color: RED },
  { name: 'appointments', rows: 90, size: '1.1 MB', indexed: false, color: GREEN },
  { name: 'admissions', rows: 60, size: '0.9 MB', indexed: true, color: AMBER },
  { name: 'risk_predictions', rows: 60, size: '1.0 MB', indexed: true, color: PURPLE },
  { name: 'query_logs', rows: 234, size: '3.2 MB', indexed: false, color: BLUE },
  { name: 'ai_chat_history', rows: 89, size: '2.1 MB', indexed: false, color: CYAN },
  { name: 'staff_assignments', rows: 20, size: '0.4 MB', indexed: false, color: GREEN },
  { name: 'guardians', rows: 60, size: '1.1 MB', indexed: false, color: AMBER },
  { name: 'notifications', rows: 45, size: '0.7 MB', indexed: false, color: PURPLE },
  { name: 'users', rows: 4, size: '0.1 MB', indexed: true, color: BLUE },
]

const growthData = [
  { month: 'Jan', records: 4200, size: 12 }, { month: 'Feb', records: 5800, size: 16 },
  { month: 'Mar', records: 7100, size: 21 }, { month: 'Apr', records: 8900, size: 26 },
  { month: 'May', records: 11200, size: 32 }, { month: 'Jun', records: 1454, size: 38 },
]

const queryPerfData = [
  { name: 'Patients', reads: 423, writes: 89 }, { name: 'Vitals', reads: 891, writes: 480 },
  { name: 'Alerts', reads: 234, writes: 17 }, { name: 'Queries', reads: 567, writes: 234 },
  { name: 'AI Chat', reads: 189, writes: 89 },
]

export default function DataRepository() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/dashboard/stats').then(r => setStats(r.data)).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const totalRows = DB_TABLES.reduce((a, t) => a + t.rows, 0)
  const totalSize = DB_TABLES.reduce((a, t) => a + parseFloat(t.size), 0).toFixed(1)

  const cards = [
    { label: 'Total Records', val: totalRows.toLocaleString(), icon: Database, color: CYAN, sub: 'Across all tables' },
    { label: 'DB Tables', val: DB_TABLES.length, icon: Table, color: BLUE, sub: `${DB_TABLES.filter(t=>t.indexed).length} indexed` },
    { label: 'Total Storage', val: `${totalSize} MB`, icon: HardDrive, color: GREEN, sub: 'SQLite database' },
    { label: 'Data Sources', val: '4', icon: Layers, color: AMBER, sub: 'Clinical + AI + Query + Admin' },
    { label: 'Indexed Tables', val: DB_TABLES.filter(t=>t.indexed).length, icon: Server, color: PURPLE, sub: 'B+ Tree + Hash' },
    { label: 'Query Load (today)', val: '234', icon: BarChart2, color: RED, sub: 'SELECT + INSERT' },
  ]

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Database className="w-6 h-6" style={{ color: CYAN }} /> Healthcare Data Repository
          </h2>
          <p className="text-sm mt-1" style={{ color: '#7B9BB8' }}>Database statistics · Table overview · Data growth analytics</p>
        </div>
        <button onClick={() => window.location.reload()} className="btn-ghost flex items-center gap-2 text-sm">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 stagger-children">
        {cards.map(c => (
          <div key={c.label} className="stat-card">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider" style={{ color: '#7B9BB8' }}>{c.label}</p>
                <p className="text-3xl font-bold mt-1" style={{ color: c.color }}>{c.val}</p>
                <p className="text-xs mt-1" style={{ color: '#4A6480' }}>{c.sub}</p>
              </div>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${c.color}18` }}>
                <c.icon className="w-5 h-5" style={{ color: c.color }} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass p-5">
          <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">Data Growth Over Time</h3>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={growthData}>
              <defs>
                <linearGradient id="colorRec" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={CYAN} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={CYAN} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(123,155,184,0.08)" />
              <XAxis dataKey="month" stroke="#4A6480" tick={{ fill: '#7B9BB8', fontSize: 11 }} />
              <YAxis stroke="#4A6480" tick={{ fill: '#7B9BB8', fontSize: 11 }} />
              <Tooltip contentStyle={{ background: '#0D1B2E', border: `1px solid ${CYAN}`, borderRadius: 8 }} />
              <Area type="monotone" dataKey="records" stroke={CYAN} fill="url(#colorRec)" strokeWidth={2} name="Records" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="glass p-5">
          <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">Table Read/Write Operations</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={queryPerfData} barSize={16}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(123,155,184,0.08)" />
              <XAxis dataKey="name" stroke="#4A6480" tick={{ fill: '#7B9BB8', fontSize: 11 }} />
              <YAxis stroke="#4A6480" tick={{ fill: '#7B9BB8', fontSize: 11 }} />
              <Tooltip contentStyle={{ background: '#0D1B2E', border: `1px solid ${CYAN}`, borderRadius: 8 }} />
              <Bar dataKey="reads" name="Reads" fill={CYAN} radius={[3, 3, 0, 0]} />
              <Bar dataKey="writes" name="Writes" fill={GREEN} radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Table Explorer */}
      <div className="glass overflow-x-auto">
        <div className="p-4 border-b flex items-center gap-2" style={{ borderColor: 'rgba(0,212,255,0.1)' }}>
          <Table className="w-4 h-4" style={{ color: CYAN }} />
          <h3 className="font-semibold text-white text-sm">Database Table Explorer</h3>
          <span className="ml-auto text-xs px-2 py-0.5 rounded-full" style={{ background: `${CYAN}15`, color: CYAN }}>
            {DB_TABLES.length} tables · SQLite
          </span>
        </div>
        <table className="mqx-table">
          <thead><tr><th>Table Name</th><th>Rows</th><th>Size</th><th>Index</th><th>Storage %</th></tr></thead>
          <tbody>
            {DB_TABLES.map(t => (
              <tr key={t.name}>
                <td>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ background: t.color }} />
                    <code className="text-xs font-mono text-white">{t.name}</code>
                  </div>
                </td>
                <td className="font-mono text-sm" style={{ color: t.color }}>{t.rows.toLocaleString()}</td>
                <td className="text-sm" style={{ color: '#7B9BB8' }}>{t.size}</td>
                <td>
                  {t.indexed
                    ? <span className="badge-active">B+ Tree</span>
                    : <span className="badge-discharged">None</span>}
                </td>
                <td>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full" style={{ background: 'rgba(123,155,184,0.1)' }}>
                      <div className="h-full rounded-full" style={{
                        width: `${(parseFloat(t.size) / parseFloat(totalSize) * 100).toFixed(0)}%`,
                        background: t.color,
                      }} />
                    </div>
                    <span className="text-xs w-8 text-right" style={{ color: '#4A6480' }}>
                      {(parseFloat(t.size) / parseFloat(totalSize) * 100).toFixed(0)}%
                    </span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Live Stats from API */}
      {stats && (
        <div className="glass p-5">
          <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">Live Repository Summary</h3>
          <div className="grid grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              ['Patients', stats.patients, CYAN], ['Doctors', stats.doctors, BLUE],
              ['Nurses', stats.nurses, GREEN], ['Wards', stats.wards, AMBER],
              ['Alerts', stats.alerts, RED], ['High Risk', stats.high_risk, PURPLE]
            ].map(([k, v, c]) => (
              <div key={k} className="text-center p-3 rounded-xl" style={{ background: `${c}08`, border: `1px solid ${c}20` }}>
                <p className="text-2xl font-bold" style={{ color: c }}>{v}</p>
                <p className="text-xs mt-0.5" style={{ color: '#7B9BB8' }}>{k}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
