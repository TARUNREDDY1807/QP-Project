import React, { useState, useEffect } from 'react'
import { Activity, Cpu, Wifi, RefreshCw, AlertTriangle, CheckCircle, HelpCircle, HardDrive } from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

const CYAN = '#00D4FF', GREEN = '#00E676', AMBER = '#FFB300', RED = '#FF3D57', BLUE = '#0066FF', PURPLE = '#7B2FBE'

export default function IoTMonitoring() {
  const [running, setRunning] = useState(true)
  const [ecgData, setEcgData] = useState([])
  const [devices, setDevices] = useState([
    { id: 'dev-1', name: 'ICU ECG Patch #4', patient: 'Rajesh Kumar', type: 'ECG Monitor', status: 'Online', battery: 92, signal: 'Strong' },
    { id: 'dev-2', name: 'SPO2 Pulse Ox Sensor', patient: 'Priya Nair', type: 'Pulse Oximeter', status: 'Online', battery: 84, signal: 'Strong' },
    { id: 'dev-3', name: 'NIBP Cuff (Ward B)', patient: 'Anand Singh', type: 'BP Monitor', status: 'Syncing', battery: 45, signal: 'Moderate' },
    { id: 'dev-4', name: 'Smart Temp Thermometer', patient: 'Kavita Rao', type: 'Temp Sensor', status: 'Online', battery: 100, signal: 'Strong' },
    { id: 'dev-5', name: 'GlucoTrack Sync CGM', patient: 'Ramesh Gupta', type: 'Glucometer', status: 'Offline', battery: 0, signal: 'None' }
  ])
  const [alerts, setAlerts] = useState([])

  // Live ECG Simulator
  useEffect(() => {
    if (!running) return

    let counter = 0
    // Initial data
    const initial = Array.from({ length: 40 }, (_, i) => {
      counter = i
      return { t: i, val: Math.sin(i * 0.3) * 10 + 75 + (i % 6 === 0 ? 30 : i % 6 === 1 ? -15 : 0) }
    })
    setEcgData(initial)

    const interval = setInterval(() => {
      counter++
      setEcgData(prev => {
        const baseSin = Math.sin(counter * 0.3) * 10 + 75
        // Add ECG complex spike periodically
        const spike = counter % 6 === 0 ? 30 : counter % 6 === 1 ? -15 : 0
        const nextVal = baseSin + spike
        
        return [...prev.slice(1), { t: counter, val: parseFloat(nextVal.toFixed(1)) }]
      })
    }, 150)

    return () => clearInterval(interval)
  }, [running])

  const toggleDevice = (id) => {
    setDevices(prev => prev.map(d => {
      if (d.id === id) {
        const nextStatus = d.status === 'Online' ? 'Offline' : 'Online'
        return { 
          ...d, 
          status: nextStatus,
          battery: nextStatus === 'Online' ? 85 : 0,
          signal: nextStatus === 'Online' ? 'Strong' : 'None'
        }
      }
      return d
    }))
  }

  const triggerMockAnomaly = () => {
    setAlerts(prev => [
      { id: Date.now(), msg: 'DEVICE ALERT: ICU ECG Patch #4 signal drop detected', time: new Date().toLocaleTimeString() },
      ...prev
    ])
  }

  const stats = [
    { label: 'Connected Devices', val: devices.filter(d => d.status === 'Online' || d.status === 'Syncing').length, color: CYAN, icon: Wifi },
    { label: 'Telemetry Stream Rate', val: '240 Hz', icon: Activity, color: GREEN },
    { label: 'Critical IoT Alerts', val: alerts.length, color: RED, icon: AlertTriangle },
    { label: 'Avg Hub CPU Load', val: '4.2%', color: AMBER, icon: Cpu },
  ]

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Title */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Wifi className="w-6 h-6" style={{ color: CYAN }} /> Connected IoT Sensor Monitoring
          </h2>
          <p className="text-sm mt-1" style={{ color: '#7B9BB8' }}>Live device streams · Biometric sensors · Real-time signal metrics</p>
        </div>
        <div className="flex gap-2">
          <button onClick={triggerMockAnomaly} className="btn-danger text-xs px-3 py-1.5 flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" /> Trigger Simulated Anomaly
          </button>
          <button onClick={() => setRunning(r => !r)} className="btn-cyan text-xs px-3 py-1.5">
            {running ? '⏹ Pause Stream' : '▶ Resume Stream'}
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(s => (
          <div key={s.label} className="stat-card">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#7B9BB8' }}>{s.label}</p>
                <p className="text-3xl font-bold mt-1" style={{ color: s.color }}>{s.val}</p>
              </div>
              <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: `${s.color}15` }}>
                <s.icon className="w-5 h-5" style={{ color: s.color }} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Main Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        
        {/* Left: Live Vitals Waveform Feed */}
        <div className="lg:col-span-2 space-y-4">
          <div className="glass p-5">
            <h3 className="font-semibold text-white mb-3 text-sm uppercase tracking-wider flex items-center gap-2">
              <Activity className="w-4 h-4 text-red-500 animate-pulse" /> Live ECG Waveform Feed (ICU ECG Patch #4)
            </h3>
            
            <div className="relative w-full h-[180px] bg-[#050B18] rounded-xl overflow-hidden border border-white/5">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={ecgData} margin={{ top: 15, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorEcg" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={RED} stopOpacity={0.2} />
                      <stop offset="95%" stopColor={RED} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 61, 87, 0.05)" />
                  <XAxis dataKey="t" hide />
                  <YAxis domain={[40, 120]} stroke="#4A6480" tick={{ fill: '#7B9BB8', fontSize: 9 }} />
                  <Area type="monotone" dataKey="val" stroke={RED} fill="url(#colorEcg)" strokeWidth={2} dot={false} isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
              
              <div className="absolute top-3 right-3 text-xs bg-black/60 px-2.5 py-1 rounded flex items-center gap-1.5 border border-red-500/20">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                <span className="text-red-400 font-mono font-bold">HR: {ecgData[ecgData.length - 1]?.val ? Math.round(ecgData[ecgData.length - 1].val) : 75} bpm</span>
              </div>
            </div>
          </div>

          {/* Connected Device Registry */}
          <div className="glass p-5">
            <h3 className="font-semibold text-white mb-3 text-sm uppercase tracking-wider">Device Connection Registry</h3>
            <div className="overflow-x-auto">
              <table className="mqx-table text-xs">
                <thead>
                  <tr>
                    <th>Device Identifier</th>
                    <th>Type</th>
                    <th>Patient Assignment</th>
                    <th>Battery</th>
                    <th>Signal Strength</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {devices.map(d => (
                    <tr key={d.id}>
                      <td className="font-semibold text-white">{d.name}</td>
                      <td>{d.type}</td>
                      <td style={{ color: CYAN }}>{d.patient}</td>
                      <td>
                        <span style={{ color: d.battery > 70 ? GREEN : d.battery > 20 ? AMBER : RED }}>{d.battery}%</span>
                      </td>
                      <td>{d.signal}</td>
                      <td>
                        <span className={d.status === 'Online' ? 'badge-active' : d.status === 'Syncing' ? 'badge-warning' : 'badge-discharged'}>
                          {d.status}
                        </span>
                      </td>
                      <td>
                        <button onClick={() => toggleDevice(d.id)} className="btn-ghost px-2 py-0.5 text-[10px]">
                          {d.status === 'Online' ? 'Disconnect' : 'Connect'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Col: Alerts Logs */}
        <div className="space-y-4">
          <div className="glass p-5 border" style={{ borderColor: 'rgba(255,61,87,0.1)' }}>
            <h3 className="font-semibold text-white mb-3 text-sm uppercase tracking-wider flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-500" /> IoT Signal Anomalies
            </h3>
            
            {alerts.length === 0 ? (
              <div className="py-12 text-center text-xs" style={{ color: '#4A6480' }}>
                <CheckCircle className="w-8 h-8 mx-auto mb-2 text-green-400 opacity-60" />
                No sensor signal anomalies detected.
              </div>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {alerts.map(a => (
                  <div key={a.id} className="p-3 rounded-lg border bg-red-500/5 border-red-500/10 text-xs flex gap-2">
                    <span className="text-[10px] text-mqx-500 font-mono mt-0.5">{a.time}</span>
                    <p className="text-red-300 font-semibold">{a.msg}</p>
                  </div>
                ))}
              </div>
            )}
            
            {alerts.length > 0 && (
              <button onClick={() => setAlerts([])} className="btn-ghost w-full mt-3 text-xs py-1.5">
                Clear Alerts
              </button>
            )}
          </div>

          <div className="glass p-5 space-y-3">
            <h4 className="text-xs font-bold uppercase text-white">Sensor Specifications</h4>
            <div className="space-y-2 text-xs" style={{ color: '#7B9BB8' }}>
              <p>• Telemetry node frequencies operate on 2.4GHz Zigbee mesh hospital network protocols.</p>
              <p>• Battery levels sync dynamically. Offline status triggers localized alerts automatically.</p>
              <p>• Data streams feed directly into database vital sign logs periodically.</p>
            </div>
          </div>
        </div>

      </div>
    </div>
  )
}
