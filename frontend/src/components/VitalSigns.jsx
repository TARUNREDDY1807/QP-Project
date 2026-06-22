import React, { useState, useEffect, useRef, useCallback } from 'react'
import axios from 'axios'
import { Heart, Activity, Thermometer, Wind, Search, RefreshCw, AlertTriangle, CheckCircle, TrendingUp } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'

const api = axios.create({ baseURL: '/api' })
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('mqx_token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

const CYAN='#00D4FF', GREEN='#00E676', AMBER='#FFB300', RED='#FF3D57', BLUE='#0066FF'

function Gauge({ value, min, max, label, unit, color, warning, critical }) {
  const pct = Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100))
  const status = value >= critical ? 'Critical' : value >= warning ? 'Warning' : 'Normal'
  const statusColor = status === 'Critical' ? RED : status === 'Warning' ? AMBER : GREEN
  const angle = -135 + pct * 2.7
  return (
    <div className="glass p-4 flex flex-col items-center gap-2" style={{ border: `1px solid ${statusColor}25` }}>
      <div className="relative w-28 h-28">
        <svg viewBox="0 0 120 120" className="w-full h-full">
          <path d="M 20 90 A 50 50 0 1 1 100 90" stroke="rgba(255,255,255,0.08)" strokeWidth="10" fill="none" strokeLinecap="round"/>
          <path d="M 20 90 A 50 50 0 1 1 100 90" stroke={statusColor} strokeWidth="10" fill="none" strokeLinecap="round"
                strokeDasharray="235" strokeDashoffset={235 * (1 - pct/100)} style={{ transition: 'stroke-dashoffset 1s ease' }} />
          <text x="60" y="68" textAnchor="middle" fill="white" fontSize="22" fontWeight="bold">{value}</text>
          <text x="60" y="82" textAnchor="middle" fill="#7B9BB8" fontSize="10">{unit}</text>
        </svg>
      </div>
      <p className="text-xs font-semibold text-white">{label}</p>
      <span className={status === 'Critical' ? 'badge-critical' : status === 'Warning' ? 'badge-warning' : 'badge-active'}>{status}</span>
    </div>
  )
}

function VitalCard({ icon: Icon, label, value, unit, trend, color, normal }) {
  return (
    <div className="glass p-4 flex items-center gap-4" style={{ border: `1px solid ${color}20` }}>
      <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${color}15` }}>
        <Icon className="w-6 h-6" style={{ color }} />
      </div>
      <div className="flex-1">
        <p className="text-xs" style={{ color: '#7B9BB8' }}>{label}</p>
        <p className="text-2xl font-bold mt-0.5" style={{ color }}>{value} <span className="text-sm font-normal">{unit}</span></p>
        <p className="text-xs mt-0.5" style={{ color: '#4A6480' }}>Normal: {normal}</p>
      </div>
      <div className="text-right">
        <TrendingUp className="w-4 h-4 ml-auto" style={{ color }} />
        <p className="text-xs mt-1" style={{ color: trend > 0 ? RED : GREEN }}>{trend > 0 ? '+' : ''}{trend}%</p>
      </div>
    </div>
  )
}

export default function VitalSigns() {
  const [patients, setPatients] = useState([])
  const [selected, setSelected] = useState(null)
  const [vitals, setVitals] = useState([])
  const [liveVitals, setLiveVitals] = useState({ hr: 75, sys: 120, dia: 80, spo2: 98, temp: 37.0, rr: 16 })
  const [search, setSearch] = useState('')
  const [liveHistory, setLiveHistory] = useState([])
  const [monitoring, setMonitoring] = useState(false)
  const intervalRef = useRef(null)

  useEffect(() => {
    api.get('/patients', { params: { size: 60 } }).then(r => setPatients(r.data.patients)).catch(() => {})
  }, [])

  const loadVitals = async (p) => {
    setSelected(p)
    try {
      const { data } = await api.get(`/patients/${p.id}/vitals`)
      setVitals(data)
      if (data.length > 0) {
        const v = data[0]
        setLiveVitals({ hr: v.heart_rate, sys: v.bp_systolic, dia: v.bp_diastolic, spo2: v.spo2, temp: v.temperature, rr: v.respiratory_rate })
      }
    } catch {}
  }

  const startMonitoring = () => {
    setMonitoring(true)
    setLiveHistory([])
    let tick = 0
    intervalRef.current = setInterval(() => {
      tick++
      const rand = (v, range) => Math.round((v + (Math.random()-0.5)*range) * 10)/10
      setLiveVitals(prev => {
        const next = {
          hr: Math.max(50, Math.min(140, rand(prev.hr, 6))),
          sys: Math.max(90, Math.min(180, rand(prev.sys, 8))),
          dia: Math.max(60, Math.min(110, rand(prev.dia, 5))),
          spo2: Math.max(88, Math.min(100, rand(prev.spo2, 1.5))),
          temp: Math.max(36, Math.min(40, rand(prev.temp, 0.2))),
          rr: Math.max(10, Math.min(30, rand(prev.rr, 2))),
        }
        setLiveHistory(h => [...h.slice(-30), { t: tick, ...next }])
        return next
      })
    }, 1500)
  }

  const stopMonitoring = () => {
    setMonitoring(false)
    clearInterval(intervalRef.current)
  }

  useEffect(() => () => clearInterval(intervalRef.current), [])

  const filtered = patients.filter(p => p.name?.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Activity className="w-6 h-6" style={{ color: CYAN }} /> Vital Signs Monitoring
          </h2>
          <p className="text-sm mt-1" style={{ color: '#7B9BB8' }}>Heart Rate · Blood Pressure · SpO2 · Temperature · Real-time monitoring</p>
        </div>
        <div className="flex gap-2">
          {selected && (
            monitoring
              ? <button onClick={stopMonitoring} className="btn-danger flex items-center gap-2 text-sm">⏹ Stop Monitor</button>
              : <button onClick={startMonitoring} className="btn-cyan flex items-center gap-2 text-sm">▶ Start Live Monitor</button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        {/* Patient List */}
        <div className="glass p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4" style={{ color: '#7B9BB8' }} />
            <input className="input-field text-sm" placeholder="Search…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="space-y-1 max-h-[65vh] overflow-y-auto">
            {filtered.slice(0, 30).map(p => (
              <button key={p.id} onClick={() => { loadVitals(p); stopMonitoring() }}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-sm transition-all ${selected?.id === p.id ? 'border' : 'hover:bg-white/5'}`}
                style={selected?.id === p.id ? { background: `${CYAN}12`, borderColor: `${CYAN}40`, color: CYAN } : { color: '#7B9BB8' }}>
                <div className="font-medium text-white text-xs">{p.name}</div>
                <div className="text-xs mt-0.5" style={{ color: '#4A6480' }}>#{p.id} · {p.status}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Main Panel */}
        <div className="lg:col-span-3 space-y-4">
          {!selected ? (
            <div className="glass p-16 text-center" style={{ color: '#4A6480' }}>
              <Activity className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>Select a patient to view vital signs</p>
            </div>
          ) : (
            <>
              {/* Patient Header */}
              <div className="glass p-3 flex items-center gap-3" style={{ border: `1px solid ${CYAN}20` }}>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold" style={{ background: `linear-gradient(135deg,${CYAN},${BLUE})` }}>
                  {selected.name?.charAt(0)}
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-white">{selected.name}</p>
                  <p className="text-xs" style={{ color: '#7B9BB8' }}>{selected.diagnosis} · {selected.ward}</p>
                </div>
                {monitoring && (
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-full" style={{ background: 'rgba(0,230,118,0.1)', border: '1px solid rgba(0,230,118,0.2)' }}>
                    <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: GREEN }} />
                    <span className="text-xs font-semibold" style={{ color: GREEN }}>LIVE</span>
                  </div>
                )}
              </div>

              {/* Gauge Row */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <Gauge value={Math.round(liveVitals.hr)} min={40} max={160} label="Heart Rate" unit="bpm" color={RED} warning={100} critical={130} />
                <Gauge value={Math.round(liveVitals.sys)} min={80} max={200} label="BP Systolic" unit="mmHg" color={AMBER} warning={140} critical={180} />
                <Gauge value={parseFloat(liveVitals.spo2.toFixed(1))} min={85} max={100} label="SpO2" unit="%" color={CYAN} warning={95} critical={92} />
                <Gauge value={parseFloat(liveVitals.temp.toFixed(1))} min={35} max={42} label="Temperature" unit="°C" color={GREEN} warning={38} critical={39.5} />
              </div>

              {/* Vital Cards */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                <VitalCard icon={Heart} label="Heart Rate" value={Math.round(liveVitals.hr)} unit="bpm" trend={-2.1} color={RED} normal="60–100 bpm" />
                <VitalCard icon={Activity} label="Blood Pressure" value={`${Math.round(liveVitals.sys)}/${Math.round(liveVitals.dia)}`} unit="mmHg" trend={3.5} color={AMBER} normal="120/80 mmHg" />
                <VitalCard icon={Wind} label="Respiratory Rate" value={Math.round(liveVitals.rr)} unit="bpm" trend={0.8} color={CYAN} normal="12–20 bpm" />
                <VitalCard icon={Thermometer} label="Body Temperature" value={liveVitals.temp.toFixed(1)} unit="°C" trend={1.2} color={GREEN} normal="36.1–37.2°C" />
              </div>

              {/* Live Chart */}
              {liveHistory.length > 2 && (
                <div className="glass p-4">
                  <h4 className="text-sm font-semibold mb-3 text-white flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: GREEN }} />
                    Live Vital Trend
                  </h4>
                  <ResponsiveContainer width="100%" height={160}>
                    <LineChart data={liveHistory}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(123,155,184,0.08)" />
                      <XAxis dataKey="t" hide />
                      <YAxis domain={['auto', 'auto']} stroke="#4A6480" tick={{ fill: '#7B9BB8', fontSize: 10 }} />
                      <Tooltip contentStyle={{ background: '#0D1B2E', border: `1px solid ${CYAN}`, borderRadius: 8, fontSize: 11 }} />
                      <ReferenceLine y={100} stroke={RED} strokeDasharray="3 3" opacity={0.4} />
                      <Line type="monotone" dataKey="hr" stroke={RED} dot={false} name="HR" strokeWidth={2} />
                      <Line type="monotone" dataKey="sys" stroke={AMBER} dot={false} name="BP Sys" strokeWidth={2} />
                      <Line type="monotone" dataKey="spo2" stroke={CYAN} dot={false} name="SpO2" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* Historical Vitals */}
              {vitals.length > 0 && (
                <div className="glass p-4">
                  <h4 className="text-sm font-semibold mb-3 text-white">Historical Recordings ({vitals.length})</h4>
                  <div className="overflow-x-auto">
                    <table className="mqx-table text-xs">
                      <thead><tr><th>Time</th><th>HR</th><th>BP</th><th>SpO2</th><th>Temp</th><th>RR</th><th>NEWS2</th><th>Status</th></tr></thead>
                      <tbody>
                        {vitals.slice(0, 8).map(v => (
                          <tr key={v.id}>
                            <td>{v.recorded_at?.slice(0,16).replace('T',' ')}</td>
                            <td>{v.heart_rate}</td>
                            <td>{v.bp_systolic}/{v.bp_diastolic}</td>
                            <td>{v.spo2}%</td>
                            <td>{v.temperature}°C</td>
                            <td>{v.respiratory_rate}</td>
                            <td>{v.news2_score}</td>
                            <td><span className={v.status==='Critical'?'badge-critical':v.status==='Warning'?'badge-warning':'badge-active'}>{v.status}</span></td>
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
      </div>
    </div>
  )
}
