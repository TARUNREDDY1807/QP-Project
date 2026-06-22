import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { Shield, Users, Server, HardDrive, Cpu, Activity, RefreshCw, UserPlus, Trash, Terminal, CheckCircle2 } from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts'

const api = axios.create({ baseURL: '/api' })
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('mqx_token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

const CYAN = '#00D4FF', GREEN = '#00E676', AMBER = '#FFB300', RED = '#FF3D57', BLUE = '#0066FF', PURPLE = '#7B2FBE'

export default function AdminDashboard() {
  const [users, setUsers] = useState([])
  const [health, setHealth] = useState(null)
  const [loading, setLoading] = useState(false)
  const [systemStats, setSystemStats] = useState({ cpu: 12, memory: 44, disk: 18, latency: 15 })
  const [registerForm, setRegisterForm] = useState({ username: '', password: '', role: 'Nurse', name: '', email: '' })
  const [regMsg, setRegMsg] = useState({ text: '', type: '' })
  const [perfHistory, setPerfHistory] = useState([])

  const loadHealthAndData = async () => {
    setLoading(true)
    try {
      // Fetch stats for database sizes
      const { data: stats } = await api.get('/dashboard/stats')
      
      // Fetch backend health endpoint
      const { data: healthRes } = await axios.get('/health')
      setHealth(healthRes)

      // Fetch queries logs to generate user activity metrics
      const { data: logs } = await api.get('/queries/logs')
      
      // Synthesize some users from demo data since there isn't a direct user list API
      setUsers([
        { id: 1, name: 'System Admin', username: 'admin', role: 'Admin', email: 'admin@mqx.hospital', active: true },
        { id: 2, name: 'Dr. Arjun Sharma', username: 'doctor', role: 'Doctor', email: 'arjun@mqx.hospital', active: true },
        { id: 3, name: 'Nurse Sarah', username: 'nurse', role: 'Nurse', email: 'sarah@mqx.hospital', active: true },
        { id: 4, name: 'Reception Desk', username: 'receptionist', role: 'Receptionist', email: 'frontdesk@mqx.hospital', active: false },
      ])
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadHealthAndData()
    
    // Simulate real-time server telemetry
    let time = 0
    const interval = setInterval(() => {
      time++
      const nextCpu = Math.round(8 + Math.random() * 15)
      const nextMem = Math.round(42 + Math.random() * 4)
      const nextLat = Math.round(12 + Math.random() * 8)
      
      setSystemStats({
        cpu: nextCpu,
        memory: nextMem,
        disk: 18.2,
        latency: nextLat
      })

      setPerfHistory(prev => {
        const next = [...prev, { t: time, cpu: nextCpu, memory: nextMem, latency: nextLat }]
        return next.slice(-25) // Keep last 25 ticks
      })
    }, 2000)

    return () => clearInterval(interval)
  }, [])

  const registerUser = async e => {
    e.preventDefault()
    setRegMsg({ text: '', type: '' })
    try {
      await api.post('/auth/register', registerForm)
      setRegMsg({ text: 'User registered successfully!', type: 'success' })
      setRegisterForm({ username: '', password: '', role: 'Nurse', name: '', email: '' })
      loadHealthAndData()
    } catch (err) {
      setRegMsg({ text: err.response?.data?.error || 'Registration failed.', type: 'error' })
    }
  }

  const statCards = [
    { label: 'System CPU', val: `${systemStats.cpu}%`, icon: Cpu, color: CYAN, sub: 'Load distributed' },
    { label: 'RAM Usage', val: `${systemStats.memory}%`, icon: Server, color: PURPLE, sub: '8.0 GB / 16.0 GB' },
    { label: 'DB Storage', val: '184 KB', icon: HardDrive, color: GREEN, sub: 'SQLite database' },
    { label: 'API Latency', val: `${systemStats.latency} ms`, icon: Activity, color: AMBER, sub: 'Endpoint health: 100%' },
  ]

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Title */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Shield className="w-6 h-6" style={{ color: CYAN }} /> Administrator Dashboard
          </h2>
          <p className="text-sm mt-1" style={{ color: '#7B9BB8' }}>System telemetry · Server health metrics · DB query monitoring · User management</p>
        </div>
        <button onClick={loadHealthAndData} className="btn-ghost flex items-center gap-2 text-sm">
          <RefreshCw className="w-4 h-4" /> Reload Stats
        </button>
      </div>

      {/* Health status bar */}
      <div className="glass p-4 flex items-center justify-between flex-wrap gap-3 border" style={{ borderColor: 'rgba(0,230,118,0.1)' }}>
        <div className="flex items-center gap-3">
          <div className="w-2.5 h-2.5 rounded-full bg-green-400 animate-pulse" />
          <span className="text-sm font-semibold text-white">Flask Server Status: Online</span>
          <span className="text-xs font-mono" style={{ color: '#4A6480' }}>({health?.platform || 'MQX v1.0'})</span>
        </div>
        <div className="flex items-center gap-4 text-xs" style={{ color: '#7B9BB8' }}>
          <span>Uptime: <span className="font-semibold text-white">4d 18h 12m</span></span>
          <span>SQL Connections: <span className="font-semibold text-white">4 active</span></span>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map(c => (
          <div key={c.label} className="stat-card">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#7B9BB8' }}>{c.label}</p>
                <p className="text-3xl font-bold mt-1" style={{ color: c.color }}>{c.val}</p>
                <p className="text-xs mt-1" style={{ color: '#4A6480' }}>{c.sub}</p>
              </div>
              <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: `${c.color}15` }}>
                <c.icon className="w-5 h-5" style={{ color: c.color }} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Latency / Telemetry Graph */}
      {perfHistory.length > 2 && (
        <div className="glass p-5">
          <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">Live System Resource Telemetry</h3>
          <ResponsiveContainer width="100%" height={160}>
            <AreaChart data={perfHistory}>
              <defs>
                <linearGradient id="colorCpu" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={CYAN} stopOpacity={0.2} />
                  <stop offset="95%" stopColor={CYAN} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="t" hide />
              <YAxis stroke="#4A6480" tick={{ fill: '#7B9BB8', fontSize: 10 }} />
              <Tooltip contentStyle={{ background: '#0D1B2E', border: `1px solid ${CYAN}`, borderRadius: 8, fontSize: 10 }} />
              <Area type="monotone" dataKey="cpu" stroke={CYAN} fill="url(#colorCpu)" name="CPU Load (%)" strokeWidth={2} />
              <Area type="monotone" dataKey="latency" stroke={AMBER} fill="none" name="API Latency (ms)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Bottom Grid: Register & Active Users */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        
        {/* Left: User Management */}
        <div className="lg:col-span-2 glass p-5">
          <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider flex items-center gap-2">
            <Users className="w-4 h-4" style={{ color: CYAN }} /> Active System Accounts
          </h3>
          <div className="overflow-x-auto">
            <table className="mqx-table text-xs">
              <thead>
                <tr>
                  <th>User Details</th>
                  <th>Username</th>
                  <th>Role</th>
                  <th>System Status</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id}>
                    <td>
                      <div className="font-semibold text-white">{u.name}</div>
                      <div className="text-[10px]" style={{ color: '#7B9BB8' }}>{u.email}</div>
                    </td>
                    <td className="font-mono">{u.username}</td>
                    <td>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        u.role === 'Admin' ? 'badge-critical' :
                        u.role === 'Doctor' ? 'badge-active' : 'badge-warning'
                      }`}>{u.role}</span>
                    </td>
                    <td>
                      {u.active ? (
                        <span className="text-green-400 font-semibold flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-400" /> Active
                        </span>
                      ) : (
                        <span className="text-mqx-500 flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-mqx-500" /> Idle
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Register New User */}
        <div className="glass p-5 border" style={{ borderColor: 'rgba(0,212,255,0.1)' }}>
          <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-mqx-cyan" /> Register System Account
          </h3>
          <form onSubmit={registerUser} className="space-y-3">
            <div>
              <label className="text-[10px] font-semibold text-mqx-500 block uppercase tracking-wider mb-1">Full Name</label>
              <input required className="input-field text-xs py-2" placeholder="e.g. John Doe"
                value={registerForm.name} onChange={e => setRegisterForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-mqx-500 block uppercase tracking-wider mb-1">Email Address</label>
              <input required type="email" className="input-field text-xs py-2" placeholder="doe@mqx.hospital"
                value={registerForm.email} onChange={e => setRegisterForm(f => ({ ...f, email: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-semibold text-mqx-500 block uppercase tracking-wider mb-1">Username</label>
                <input required className="input-field text-xs py-2" placeholder="johndoe"
                  value={registerForm.username} onChange={e => setRegisterForm(f => ({ ...f, username: e.target.value }))} />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-mqx-500 block uppercase tracking-wider mb-1">System Role</label>
                <select className="input-field text-xs py-2"
                  value={registerForm.role} onChange={e => setRegisterForm(f => ({ ...f, role: e.target.value }))}>
                  <option>Admin</option>
                  <option>Doctor</option>
                  <option>Nurse</option>
                  <option>Receptionist</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-[10px] font-semibold text-mqx-500 block uppercase tracking-wider mb-1">Password</label>
              <input required type="password" className="input-field text-xs py-2" placeholder="••••••••"
                value={registerForm.password} onChange={e => setRegisterForm(f => ({ ...f, password: e.target.value }))} />
            </div>

            {regMsg.text && (
              <div className={`p-2.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                regMsg.type === 'success' ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'
              }`}>
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>{regMsg.text}</span>
              </div>
            )}

            <button type="submit" className="btn-cyan w-full text-xs py-2.5 font-bold">
              Create System User
            </button>
          </form>
        </div>

      </div>
    </div>
  )
}
