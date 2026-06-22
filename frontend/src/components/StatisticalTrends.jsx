import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { TrendingUp, Activity, Users, BedDouble, Stethoscope, Calendar, RefreshCw } from 'lucide-react'
import {
  AreaChart, Area, LineChart, Line, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Legend, Cell
} from 'recharts'

const api = axios.create({ baseURL: '/api' })
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('mqx_token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

const CYAN='#00D4FF', GREEN='#00E676', AMBER='#FFB300', RED='#FF3D57', PURPLE='#7B2FBE', BLUE='#0066FF'

const admissionTrend = [
  { month: 'Jan', admissions: 48, discharges: 42, critical: 8 },
  { month: 'Feb', admissions: 56, discharges: 50, critical: 11 },
  { month: 'Mar', admissions: 61, discharges: 58, critical: 9 },
  { month: 'Apr', admissions: 72, discharges: 65, critical: 14 },
  { month: 'May', admissions: 68, discharges: 70, critical: 12 },
  { month: 'Jun', admissions: 60, discharges: 55, critical: 17 },
]

const diseaseTrend = [
  { month: 'Jan', Diabetes: 12, Hypertension: 18, Cardiac: 8, Respiratory: 10 },
  { month: 'Feb', Diabetes: 14, Hypertension: 21, Cardiac: 9, Respiratory: 12 },
  { month: 'Mar', Diabetes: 17, Hypertension: 19, Cardiac: 11, Respiratory: 15 },
  { month: 'Apr', Diabetes: 20, Hypertension: 24, Cardiac: 13, Respiratory: 18 },
  { month: 'May', Diabetes: 18, Hypertension: 22, Cardiac: 10, Respiratory: 16 },
  { month: 'Jun', Diabetes: 22, Hypertension: 26, Cardiac: 14, Respiratory: 19 },
]

const wardOccupancy = [
  { ward: 'Cardiac ICU', capacity: 10, occupied: 9 },
  { ward: 'Neuro ICU', capacity: 8, occupied: 7 },
  { ward: 'General A', capacity: 20, occupied: 14 },
  { ward: 'General B', capacity: 20, occupied: 17 },
  { ward: 'Emergency', capacity: 12, occupied: 11 },
  { ward: 'Pediatric', capacity: 15, occupied: 8 },
  { ward: 'Oncology', capacity: 12, occupied: 10 },
]

const resourceTrend = [
  { month: 'Jan', doctors: 18, nurses: 22, beds: 72 },
  { month: 'Feb', doctors: 19, nurses: 23, beds: 78 },
  { month: 'Mar', doctors: 20, nurses: 25, beds: 85 },
  { month: 'Apr', doctors: 20, nurses: 25, beds: 91 },
  { month: 'May', doctors: 20, nurses: 25, beds: 88 },
  { month: 'Jun', doctors: 20, nurses: 25, beds: 82 },
]

const doctorWorkload = [
  { doctor: 'Dr. Sharma', patients: 18, critical: 4 },
  { doctor: 'Dr. Mehta', patients: 14, critical: 2 },
  { doctor: 'Dr. Verma', patients: 16, critical: 5 },
  { doctor: 'Dr. Nair', patients: 12, critical: 1 },
  { doctor: 'Dr. Iyer', patients: 20, critical: 6 },
]

const TT = { contentStyle: { background: '#0D1B2E', border: `1px solid #00D4FF`, borderRadius: 8, fontSize: 11 } }

export default function StatisticalTrends() {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    api.get('/dashboard/stats').then(r => setStats(r.data)).catch(() => {})
  }, [])

  const summaryCards = [
    { label: 'Admission Trend', val: '+8.3%', sub: 'vs last month', icon: Activity, color: CYAN },
    { label: 'Avg Stay (days)', val: '5.2', sub: '-0.8 days improved', icon: Calendar, color: GREEN },
    { label: 'Ward Utilisation', val: '82%', sub: 'Across all wards', icon: BedDouble, color: AMBER },
    { label: 'Doctor Load avg', val: '16 pts', sub: 'Per active doctor', icon: Stethoscope, color: PURPLE },
  ]

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <TrendingUp className="w-6 h-6" style={{ color: CYAN }} /> Statistical Trends
        </h2>
        <p className="text-sm mt-1" style={{ color: '#7B9BB8' }}>Admission trends · Disease patterns · Resource utilisation · Ward occupancy</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 stagger-children">
        {summaryCards.map(c => (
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

      {/* Admission Trend */}
      <div className="glass p-5">
        <h3 className="font-semibold text-white mb-4 flex items-center gap-2 text-sm uppercase tracking-wider">
          <Activity className="w-4 h-4" style={{ color: CYAN }} /> Patient Admission Trends
        </h3>
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={admissionTrend}>
            <defs>
              <linearGradient id="admGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={CYAN} stopOpacity={0.25} />
                <stop offset="95%" stopColor={CYAN} stopOpacity={0} />
              </linearGradient>
              <linearGradient id="disGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={GREEN} stopOpacity={0.2} />
                <stop offset="95%" stopColor={GREEN} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(123,155,184,0.08)" />
            <XAxis dataKey="month" stroke="#4A6480" tick={{ fill: '#7B9BB8', fontSize: 11 }} />
            <YAxis stroke="#4A6480" tick={{ fill: '#7B9BB8', fontSize: 11 }} />
            <Tooltip {...TT} />
            <Legend wrapperStyle={{ fontSize: 11, color: '#7B9BB8' }} />
            <Area type="monotone" dataKey="admissions" stroke={CYAN} fill="url(#admGrad)" strokeWidth={2} name="Admissions" />
            <Area type="monotone" dataKey="discharges" stroke={GREEN} fill="url(#disGrad)" strokeWidth={2} name="Discharges" />
            <Line type="monotone" dataKey="critical" stroke={RED} strokeWidth={2} dot={{ fill: RED, r: 3 }} name="Critical" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Disease Trends */}
        <div className="glass p-5">
          <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">Disease Trends Over Time</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={diseaseTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(123,155,184,0.08)" />
              <XAxis dataKey="month" stroke="#4A6480" tick={{ fill: '#7B9BB8', fontSize: 10 }} />
              <YAxis stroke="#4A6480" tick={{ fill: '#7B9BB8', fontSize: 10 }} />
              <Tooltip {...TT} />
              <Legend wrapperStyle={{ fontSize: 10, color: '#7B9BB8' }} />
              <Line type="monotone" dataKey="Diabetes" stroke={AMBER} strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="Hypertension" stroke={RED} strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="Cardiac" stroke={PURPLE} strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="Respiratory" stroke={CYAN} strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Ward Occupancy */}
        <div className="glass p-5">
          <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">Ward Occupancy Rates</h3>
          <div className="space-y-2.5">
            {wardOccupancy.map(w => {
              const pct = Math.round((w.occupied / w.capacity) * 100)
              const color = pct >= 90 ? RED : pct >= 75 ? AMBER : GREEN
              return (
                <div key={w.ward}>
                  <div className="flex justify-between text-xs mb-1">
                    <span style={{ color: '#E8F4FD' }}>{w.ward}</span>
                    <span style={{ color }}>{w.occupied}/{w.capacity} ({pct}%)</span>
                  </div>
                  <div className="h-2 rounded-full" style={{ background: 'rgba(123,155,184,0.1)' }}>
                    <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${pct}%`, background: color }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Resource Utilisation */}
        <div className="glass p-5">
          <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">Resource Utilisation Trend</h3>
          <ResponsiveContainer width="100%" height={190}>
            <BarChart data={resourceTrend} barSize={14}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(123,155,184,0.08)" />
              <XAxis dataKey="month" stroke="#4A6480" tick={{ fill: '#7B9BB8', fontSize: 10 }} />
              <YAxis stroke="#4A6480" tick={{ fill: '#7B9BB8', fontSize: 10 }} />
              <Tooltip {...TT} />
              <Legend wrapperStyle={{ fontSize: 10, color: '#7B9BB8' }} />
              <Bar dataKey="doctors" fill={BLUE} name="Doctors" radius={[3, 3, 0, 0]} />
              <Bar dataKey="nurses" fill={GREEN} name="Nurses" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Doctor Workload */}
        <div className="glass p-5">
          <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">Doctor Workload Distribution</h3>
          <div className="space-y-2.5">
            {doctorWorkload.map(d => (
              <div key={d.doctor}>
                <div className="flex justify-between text-xs mb-1">
                  <span style={{ color: '#E8F4FD' }}>{d.doctor}</span>
                  <span style={{ color: '#7B9BB8' }}>{d.patients} pts · <span style={{ color: RED }}>{d.critical} critical</span></span>
                </div>
                <div className="h-2 rounded-full" style={{ background: 'rgba(123,155,184,0.1)' }}>
                  <div className="h-full rounded-full" style={{ width: `${(d.patients / 25) * 100}%`, background: `linear-gradient(90deg, ${CYAN}, ${BLUE})` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
