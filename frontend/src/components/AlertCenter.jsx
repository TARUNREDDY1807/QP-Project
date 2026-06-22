import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { AlertTriangle, Shield, CheckCircle, Clock, Zap, Search, RefreshCw, X, AlertCircle } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

const api = axios.create({ baseURL: '/api' })
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('mqx_token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

const CYAN = '#00D4FF', GREEN = '#00E676', AMBER = '#FFB300', RED = '#FF3D57', BLUE = '#0066FF', PURPLE = '#7B2FBE'

export default function AlertCenter() {
  const [alerts, setAlerts] = useState([])
  const [loading, setLoading] = useState(false)
  const [filter, setFilter] = useState('Unresolved') // 'Unresolved' | 'Risk' | 'Clinical' | 'System' | 'History'
  const [search, setSearch] = useState('')

  const loadAlerts = async () => {
    setLoading(true)
    try {
      // Fetch alerts from API
      // To simulate other types (Clinical, Risk, System), we will fetch all and categorize them locally
      const { data } = await api.get('/alerts')
      
      // If we got clinical/risk vitals alerts from SQLite, populate them.
      // We will also inject some mock alerts to represent Risk and System alerts if they aren't fully populated.
      const enrichedAlerts = [
        ...data,
        { id: 'm1', patient: 'Kavita Rao', type: 'ML Risk Alert', message: '[Kavita Rao] High Risk predicted: Diabetes + Cardiovascular Complications', status: 'Unresolved', created_at: new Date(Date.now() - 3600000).toISOString() },
        { id: 'm2', patient: 'Ramesh Gupta', type: 'Clinical Alert', message: '[Ramesh Gupta] Uncontrolled Blood Sugar: 182 mg/dL', status: 'Unresolved', created_at: new Date(Date.now() - 7200000).toISOString() },
        { id: 'm3', patient: 'System Node 2', type: 'System Alert', message: 'SQLite database pool usage above 85% capacity threshold', status: 'Unresolved', created_at: new Date(Date.now() - 14400000).toISOString() },
        { id: 'm4', patient: 'System Auth', type: 'System Alert', message: 'Multiple failed login attempts on Dr. Priya Mehta account', status: 'Resolved', created_at: new Date(Date.now() - 86400000).toISOString() },
      ]
      
      setAlerts(enrichedAlerts)
    } catch {}
    finally { setLoading(false) }
  }

  useEffect(() => {
    loadAlerts()
  }, [])

  const handleResolve = async (id) => {
    if (typeof id === 'string' && id.startsWith('m')) {
      // Resolve mock alerts locally
      setAlerts(prev => prev.map(a => a.id === id ? { ...a, status: 'Resolved' } : a))
    } else {
      // Call real API
      try {
        await api.put(`/alerts/${id}`)
        loadAlerts()
      } catch {}
    }
  }

  // Grouping / filtering logic
  const getFilteredAlerts = () => {
    return alerts.filter(a => {
      // Matches Search
      const matchesSearch = 
        (a.patient && a.patient.toLowerCase().includes(search.toLowerCase())) ||
        (a.message && a.message.toLowerCase().includes(search.toLowerCase())) ||
        (a.type && a.type.toLowerCase().includes(search.toLowerCase()))

      if (!matchesSearch) return false

      if (filter === 'Unresolved') return a.status === 'Unresolved'
      if (filter === 'History') return true // Shows both resolved and unresolved
      if (filter === 'Risk') return a.type.toLowerCase().includes('risk')
      if (filter === 'Clinical') return a.type.toLowerCase().includes('vital') || a.type.toLowerCase().includes('clinical')
      if (filter === 'System') return a.type.toLowerCase().includes('system')
      return true
    })
  }

  const activeAlerts = getFilteredAlerts()

  // Trend data for alerts
  const alertTrendData = [
    { day: 'Mon', count: 4 },
    { day: 'Tue', count: 6 },
    { day: 'Wed', count: 3 },
    { day: 'Thu', count: 8 },
    { day: 'Fri', count: 5 },
    { day: 'Sat', count: 2 },
    { day: 'Sun', count: 3 },
  ]

  const stats = {
    unresolved: alerts.filter(a => a.status === 'Unresolved').length,
    resolved: alerts.filter(a => a.status === 'Resolved').length,
    risk: alerts.filter(a => a.type.toLowerCase().includes('risk')).length,
    system: alerts.filter(a => a.type.toLowerCase().includes('system')).length,
  }

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Title */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <AlertTriangle className="w-6 h-6 text-red-500" /> Unified Alert Notification Center
          </h2>
          <p className="text-sm mt-1" style={{ color: '#7B9BB8' }}>Real-time telemetry and clinical vitals threshold warnings</p>
        </div>
        <button onClick={loadAlerts} className="btn-ghost flex items-center gap-2 text-sm">
          <RefreshCw className="w-4 h-4" /> Refresh Center
        </button>
      </div>

      {/* Grid of Alert Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Unresolved Alerts', val: stats.unresolved, color: RED, icon: Zap },
          { label: 'Clinical Vitals Alerts', val: alerts.filter(a => a.type.toLowerCase().includes('vital') || a.type.toLowerCase().includes('clinical')).length, color: AMBER, icon: AlertCircle },
          { label: 'ML Risk Warnings', val: stats.risk, color: PURPLE, icon: AlertTriangle },
          { label: 'System Telemetry Alerts', val: stats.system, color: CYAN, icon: Shield },
        ].map(card => (
          <div key={card.label} className="stat-card">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#7B9BB8' }}>{card.label}</p>
                <p className="text-3xl font-bold mt-1" style={{ color: card.color }}>{card.val}</p>
              </div>
              <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: `${card.color}15` }}>
                <card.icon className="w-5 h-5" style={{ color: card.color }} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Alert Filters and Navigation */}
      <div className="flex flex-wrap gap-3 items-center glass p-4">
        <div className="flex items-center gap-2 flex-1 min-w-48">
          <Search className="w-4 h-4" style={{ color: '#7B9BB8' }} />
          <input className="input-field text-sm" placeholder="Search by patient, alert type, message..."
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'Unresolved', label: 'Unresolved' },
            { id: 'Risk', label: 'Risk Alerts' },
            { id: 'Clinical', label: 'Clinical Alerts' },
            { id: 'System', label: 'System Alerts' },
            { id: 'History', label: 'All History' },
          ].map(t => (
            <button key={t.id} onClick={() => setFilter(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${filter === t.id ? 'btn-cyan' : 'btn-ghost'}`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Panel Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        
        {/* Left / Mid: Alerts List */}
        <div className="lg:col-span-2 space-y-3">
          {loading ? (
            <div className="glass p-12 text-center text-sm" style={{ color: '#7B9BB8' }}>
              <RefreshCw className="w-8 h-8 mx-auto mb-2 animate-spin" style={{ color: RED }} /> Loading notifications...
            </div>
          ) : activeAlerts.length === 0 ? (
            <div className="glass p-12 text-center">
              <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-3 opacity-60" />
              <p style={{ color: '#7B9BB8' }}>No {filter.toLowerCase()} notifications found matching criteria.</p>
            </div>
          ) : (
            activeAlerts.map(a => {
              const color = a.type.toLowerCase().includes('risk') ? PURPLE : a.type.toLowerCase().includes('system') ? CYAN : RED
              return (
                <div key={a.id} className={`glass p-4 flex items-start gap-4 border transition-all ${
                  a.status === 'Unresolved' ? 'border-red-500/10' : 'borderColor: "rgba(255,255,255,0.03)"'
                }`} style={a.status === 'Unresolved' ? { boxShadow: `0 0 15px ${color}08` } : {}}>
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${color}12` }}>
                    {a.status === 'Unresolved' ? (
                      <Zap className="w-5 h-5 alert-pulse" style={{ color }} />
                    ) : (
                      <CheckCircle className="w-5 h-5 text-green-400" />
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-white text-sm">{a.patient || 'System Event'}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded font-bold uppercase" style={{ background: `${color}15`, color }}>{a.type}</span>
                      <span className="text-[10px] text-mqx-500 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {a.created_at?.slice(0, 16).replace('T', ' ')}
                      </span>
                    </div>
                    <p className="text-xs font-semibold mt-1" style={{ color: a.status === 'Unresolved' ? '#FFF' : '#7B9BB8' }}>{a.message}</p>
                  </div>
                  
                  {a.status === 'Unresolved' && (
                    <button onClick={() => handleResolve(a.id)} className="btn-ghost text-[10px] px-2.5 py-1 flex-shrink-0 flex items-center gap-1 border border-white/5">
                      <CheckCircle className="w-3.5 h-3.5" /> Mark Resolved
                    </button>
                  )}
                </div>
              )
            })
          )}
        </div>

        {/* Right: Trend Chart & Guide */}
        <div className="space-y-4">
          <div className="glass p-5">
            <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">Weekly Alert Frequency</h3>
            <ResponsiveContainer width="100%" height={160}>
              <LineChart data={alertTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="day" stroke="#4A6480" tick={{ fill: '#7B9BB8', fontSize: 10 }} />
                <YAxis stroke="#4A6480" tick={{ fill: '#7B9BB8', fontSize: 10 }} />
                <Tooltip contentStyle={{ background: '#0D1B2E', border: `1px solid ${RED}`, borderRadius: 8 }} />
                <Line type="monotone" dataKey="count" stroke={RED} strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="glass p-5 space-y-3">
            <h4 className="text-xs font-bold uppercase text-white">Alert Protocol Guide</h4>
            <div className="space-y-2 text-xs" style={{ color: '#7B9BB8' }}>
              <div className="flex gap-2">
                <span className="text-red-400 font-bold">🚨 Clinical Alerts:</span>
                <span>Critical vital signs breach NEWS2 thresholds. Prompt doctor review.</span>
              </div>
              <div className="flex gap-2">
                <span style={{ color: PURPLE }} className="font-bold">⚠️ ML Risk Warnings:</span>
                <span>Algorithm predicts high probability of future complications.</span>
              </div>
              <div className="flex gap-2">
                <span style={{ color: CYAN }} className="font-bold">💻 System Telemetry:</span>
                <span>Hardware, database pool sizes, memory load, and daemon notifications.</span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  )
}
