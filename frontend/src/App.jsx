import React, { useState, useEffect, useRef, useCallback } from 'react'
import axios from 'axios'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend, RadialBarChart, RadialBar,
  AreaChart, Area,
} from 'recharts'
import {
  Activity, AlertTriangle, BedDouble, Bot, Brain, ChevronRight,
  ClipboardList, Database, Download, FlaskConical, Heart, LogOut,
  RefreshCw, Search, Send, Shield, Stethoscope, TrendingUp, User,
  Users, Zap, CheckCircle, Clock, X, Menu, BarChart2, FileText,
  Cpu, Lock, Star, Layers,
} from 'lucide-react'

// ── Custom Module Imports ──────────────────────────────────────────────────
import MedicalRecords from './components/MedicalRecords'
import LabReports from './components/LabReports'
import VitalSigns from './components/VitalSigns'
import QueryOptimization from './components/QueryOptimization'
import ClinicalRecommendations from './components/ClinicalRecommendations'
import StatisticalTrends from './components/StatisticalTrends'
import DoctorDashboard from './components/DoctorDashboard'
import StaffDashboard from './components/StaffDashboard'
import AdminDashboard from './components/AdminDashboard'
import CentralizedAlertCenter from './components/AlertCenter'
import KMeansClustering from './components/KMeansClustering'
import DataRepository from './components/DataRepository'

// ── Axios defaults ─────────────────────────────────────────────────────────
const api = axios.create({ baseURL: '/api' })
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('mqx_token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

// ── Colours ────────────────────────────────────────────────────────────────
const CYAN    = '#00D4FF'
const BLUE    = '#0066FF'
const GREEN   = '#00E676'
const RED     = '#FF3D57'
const AMBER   = '#FFB300'
const PURPLE  = '#7B2FBE'
const PIE_CLR = [CYAN, BLUE, GREEN, RED, AMBER, PURPLE, '#FF6B35', '#EC4899', '#14B8A6', '#6366F1']

// ── Particle Canvas Background ─────────────────────────────────────────────
function ParticleCanvas() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    let animId

    const resize = () => {
      canvas.width  = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    // Particles
    const particles = Array.from({ length: 80 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.5 + 0.3,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      alpha: Math.random() * 0.5 + 0.1,
      color: Math.random() > 0.5 ? '#00D4FF' : Math.random() > 0.5 ? '#0066FF' : '#7B2FBE',
    }))

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      // Draw connections
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x
          const dy = particles[i].y - particles[j].y
          const dist = Math.sqrt(dx * dx + dy * dy)
          if (dist < 130) {
            ctx.beginPath()
            ctx.moveTo(particles[i].x, particles[i].y)
            ctx.lineTo(particles[j].x, particles[j].y)
            ctx.strokeStyle = `rgba(0, 212, 255, ${0.06 * (1 - dist / 130)})`
            ctx.lineWidth = 0.5
            ctx.stroke()
          }
        }
      }

      // Draw particles
      particles.forEach(p => {
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fillStyle = p.color + Math.round(p.alpha * 255).toString(16).padStart(2, '0')
        ctx.fill()

        // Update
        p.x += p.vx; p.y += p.vy
        if (p.x < 0 || p.x > canvas.width)  p.vx *= -1
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1
      })

      animId = requestAnimationFrame(draw)
    }

    draw()
    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed', inset: 0, zIndex: 0,
        pointerEvents: 'none', opacity: 0.6,
      }}
    />
  )
}



// ── Helper: status badge ───────────────────────────────────────────────────
function Badge({ status }) {
  const cls = {
    Active: 'badge-active', Critical: 'badge-critical',
    Warning: 'badge-warning', Discharged: 'badge-discharged',
    Normal: 'badge-active', Unresolved: 'badge-critical', Resolved: 'badge-active',
  }[status] || 'badge-discharged'
  return <span className={cls}>{status}</span>
}

// ── Light Rays Animation ──────────────────────────────────────────────────
function LightRays() {
  return (
    <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden flex items-center justify-center">
      {/* Outer slow rays - gold & deep blue */}
      <div style={{
        position: 'absolute',
        width: '220vmax', height: '220vmax',
        background: [
          'conic-gradient(from 0deg,',
          'transparent 0deg, rgba(255,200,0,0.07) 7deg, transparent 14deg,',
          'transparent 34deg, rgba(0,80,255,0.06) 41deg, transparent 48deg,',
          'transparent 68deg, rgba(255,180,0,0.05) 75deg, transparent 82deg,',
          'transparent 102deg, rgba(0,120,255,0.07) 109deg, transparent 116deg,',
          'transparent 136deg, rgba(218,165,32,0.06) 143deg, transparent 150deg,',
          'transparent 170deg, rgba(30,60,255,0.06) 177deg, transparent 184deg,',
          'transparent 204deg, rgba(255,215,0,0.07) 211deg, transparent 218deg,',
          'transparent 238deg, rgba(0,100,255,0.06) 245deg, transparent 252deg,',
          'transparent 272deg, rgba(255,200,50,0.05) 279deg, transparent 286deg,',
          'transparent 306deg, rgba(0,60,220,0.06) 313deg, transparent 320deg,',
          'transparent 340deg, rgba(255,215,0,0.05) 347deg, transparent 354deg,',
          'transparent 360deg)',
        ].join(' '),
        animation: 'spin 28s linear infinite',
        borderRadius: '50%',
      }} />
      {/* Middle counter-rotating rays - yellow & electric blue */}
      <div style={{
        position: 'absolute',
        width: '180vmax', height: '180vmax',
        background: [
          'conic-gradient(from 30deg,',
          'transparent 0deg, rgba(255,220,0,0.10) 5deg, transparent 10deg,',
          'transparent 28deg, rgba(0,140,255,0.09) 33deg, transparent 38deg,',
          'transparent 56deg, rgba(255,180,0,0.08) 61deg, transparent 66deg,',
          'transparent 84deg, rgba(0,180,255,0.09) 89deg, transparent 94deg,',
          'transparent 112deg, rgba(218,165,32,0.10) 117deg, transparent 122deg,',
          'transparent 140deg, rgba(30,100,255,0.08) 145deg, transparent 150deg,',
          'transparent 168deg, rgba(255,200,0,0.09) 173deg, transparent 178deg,',
          'transparent 196deg, rgba(0,160,255,0.08) 201deg, transparent 206deg,',
          'transparent 224deg, rgba(255,215,0,0.09) 229deg, transparent 234deg,',
          'transparent 252deg, rgba(0,120,200,0.08) 257deg, transparent 262deg,',
          'transparent 280deg, rgba(255,190,0,0.07) 285deg, transparent 290deg,',
          'transparent 308deg, rgba(0,80,255,0.09) 313deg, transparent 318deg,',
          'transparent 336deg, rgba(255,215,0,0.07) 341deg, transparent 346deg,',
          'transparent 360deg)',
        ].join(' '),
        animation: 'spinReverse 18s linear infinite',
        borderRadius: '50%',
      }} />
      {/* Inner fast rays - bright gold & vivid blue */}
      <div style={{
        position: 'absolute',
        width: '130vmax', height: '130vmax',
        background: [
          'conic-gradient(from 60deg,',
          'transparent 0deg, rgba(255,215,0,0.13) 4deg, transparent 8deg,',
          'transparent 20deg, rgba(0,180,255,0.11) 24deg, transparent 28deg,',
          'transparent 40deg, rgba(255,200,0,0.12) 44deg, transparent 48deg,',
          'transparent 60deg, rgba(0,140,255,0.11) 64deg, transparent 68deg,',
          'transparent 80deg, rgba(218,165,32,0.13) 84deg, transparent 88deg,',
          'transparent 100deg, rgba(0,200,255,0.10) 104deg, transparent 108deg,',
          'transparent 120deg, rgba(255,220,0,0.11) 124deg, transparent 128deg,',
          'transparent 140deg, rgba(0,160,255,0.11) 144deg, transparent 148deg,',
          'transparent 160deg, rgba(255,180,0,0.12) 164deg, transparent 168deg,',
          'transparent 180deg, rgba(0,120,220,0.10) 184deg, transparent 188deg,',
          'transparent 200deg, rgba(255,215,0,0.11) 204deg, transparent 208deg,',
          'transparent 220deg, rgba(30,80,255,0.11) 224deg, transparent 228deg,',
          'transparent 240deg, rgba(255,200,50,0.10) 244deg, transparent 248deg,',
          'transparent 260deg, rgba(0,180,255,0.10) 264deg, transparent 268deg,',
          'transparent 280deg, rgba(218,165,32,0.11) 284deg, transparent 288deg,',
          'transparent 300deg, rgba(0,100,255,0.11) 304deg, transparent 308deg,',
          'transparent 320deg, rgba(255,215,0,0.09) 324deg, transparent 328deg,',
          'transparent 340deg, rgba(0,140,255,0.10) 344deg, transparent 348deg,',
          'transparent 360deg)',
        ].join(' '),
        animation: 'spin 10s linear infinite',
        borderRadius: '50%',
      }} />
      {/* Central radial glow */}
      <div style={{
        position: 'absolute',
        width: '700px', height: '700px',
        background: 'radial-gradient(circle, rgba(255,200,0,0.09) 0%, rgba(0,100,255,0.07) 35%, transparent 70%)',
        filter: 'blur(48px)',
        animation: 'alertPulse 5s ease-in-out infinite',
      }} />
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// LOGIN
// ════════════════════════════════════════════════════════════════════════════
function LoginPage({ onLogin }) {
  const [form, setForm] = useState({ username: '', password: '' })
  const [err, setErr]   = useState('')
  const [loading, setLoading] = useState(false)
  const [showPass, setShowPass] = useState(false)

  const submit = async e => {
    e.preventDefault(); setErr(''); setLoading(true)
    try {
      const { data } = await api.post('/auth/login', form)
      localStorage.setItem('mqx_token', data.token)
      onLogin({ role: data.role, name: data.name, id: data.id })
    } catch {
      setErr('Invalid username or password')
    } finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden"
         style={{ background: '#050B18' }}>
      <ParticleCanvas />
      <LightRays />

      {/* Animated Grid */}
      <div className="login-grid absolute inset-0 z-0" />

      {/* Decorative Rings - Gold & Blue */}
      <div className="absolute inset-0 flex items-center justify-center z-0 pointer-events-none">
        <div className="ring-1 w-[600px] h-[600px] rounded-full border opacity-15"
             style={{ borderColor: '#FFD700', boxShadow: '0 0 50px rgba(255,215,0,0.08)' }} />
        <div className="ring-2 absolute w-[450px] h-[450px] rounded-full border opacity-10"
             style={{ borderColor: '#0066FF', borderStyle: 'dashed' }} />
        <div className="ring-3 absolute w-[300px] h-[300px] rounded-full border opacity-8"
             style={{ borderColor: '#FFB300' }} />
      </div>

      {/* Gold & Blue Glow Orbs */}
      <div className="absolute top-1/4 left-1/5 w-80 h-80 rounded-full pointer-events-none z-0"
           style={{ background: 'radial-gradient(circle, rgba(255,200,0,0.08) 0%, transparent 70%)', filter: 'blur(50px)' }} />
      <div className="absolute bottom-1/4 right-1/5 w-72 h-72 rounded-full pointer-events-none z-0"
           style={{ background: 'radial-gradient(circle, rgba(255,200,0,0.10) 0%, transparent 70%)', filter: 'blur(40px)' }} />
      <div className="absolute top-1/2 right-1/3 w-56 h-56 rounded-full pointer-events-none z-0"
           style={{ background: 'radial-gradient(circle, rgba(255,215,0,0.07) 0%, transparent 70%)', filter: 'blur(45px)' }} />

      {/* Login Card */}
      <div className="glass w-full max-w-md p-8 animate-scale-in relative z-10 neon-border"
           style={{ boxShadow: '0 30px 80px rgba(0,0,0,0.65), 0 0 50px rgba(255,200,0,0.07), 0 0 80px rgba(255,215,0,0.06)' }}>

        {/* Logo */}
        <div className="text-center mb-8">
          <div className="relative inline-block mb-5">
            <div className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto"
                 style={{ background: 'linear-gradient(135deg, #FFD700, #FFB300)', boxShadow: '0 10px 40px rgba(255,200,0,0.35)' }}>
              <Activity className="w-10 h-10 text-white" />
            </div>
            <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-green-400 border-2"
                 style={{ borderColor: '#050B18', animation: 'alertPulse 2s ease-in-out infinite' }} />
          </div>
          <h1 className="text-4xl font-black tracking-tight text-gradient">MQX</h1>
          <p className="text-sm mt-1 font-medium" style={{ color: '#7B9BB8' }}>
            Medical Query Processing & Analytics
          </p>
          <div className="flex items-center justify-center gap-4 mt-3">
            {[{ icon: Shield, label: 'Secure' }, { icon: Cpu, label: 'AI-Powered' }, { icon: Zap, label: 'Real-time' }].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-1 text-xs" style={{ color: '#4A6480' }}>
                <Icon className="w-3 h-3" style={{ color: '#00D4FF' }} />
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-2 uppercase tracking-wider" style={{ color: '#7B9BB8' }}>
              Username
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: '#4A6480' }} />
              <input className="input-field pl-10" placeholder="Enter your username"
                value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-2 uppercase tracking-wider" style={{ color: '#7B9BB8' }}>
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: '#4A6480' }} />
              <input type={showPass ? 'text' : 'password'} className="input-field pl-10 pr-10"
                placeholder="Enter your password"
                value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} />
              <button type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs"
                style={{ color: '#4A6480' }}
                onClick={() => setShowPass(v => !v)}>
                {showPass ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          {err && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm animate-fade-in"
                 style={{ background: 'rgba(255,61,87,0.1)', border: '1px solid rgba(255,61,87,0.25)', color: '#FF3D57' }}>
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{err}</span>
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-cyan w-full py-3.5 text-base font-bold mt-2"
                  style={{ background: 'linear-gradient(135deg, #0055CC, #FFB300)', boxShadow: '0 4px 20px rgba(255,180,0,0.22)' }}>
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Authenticating…
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                <Activity className="w-4 h-4" />
                Sign In to MQX Platform
              </span>
            )}
          </button>
        </form>

        {/* Demo Credentials */}
        <div className="mt-6 p-4 rounded-xl"
             style={{ background: 'rgba(255,200,0,0.04)', border: '1px solid rgba(255,200,0,0.14)' }}>
          <p className="text-xs font-bold mb-2 flex items-center gap-1.5" style={{ color: '#FFD700' }}>
            <Star className="w-3.5 h-3.5" /> Demo Credentials
          </p>
          <div className="grid grid-cols-2 gap-1 text-xs" style={{ color: '#7B9BB8' }}>
            <span>admin / admin123</span>
            <span>doctor / doctor123</span>
            <span>nurse / nurse123</span>
            <span>receptionist / reception123</span>
          </div>
        </div>
      </div>
    </div>
  )
}


// ════════════════════════════════════════════════════════════════════════════
// SIDEBAR
// ════════════════════════════════════════════════════════════════════════════
const NAV_ITEMS = [
  // ── Existing Core Modules ──────────────────────────────────────────────
  { id: 'dashboard',   icon: BarChart2,     label: 'Dashboard'            },
  { id: 'patients',    icon: Users,         label: 'Patient Registry'     },
  { id: 'queries',     icon: Database,      label: 'Query Processing'     },
  { id: 'analytics',   icon: Brain,         label: 'Predictive Analytics' },
  { id: 'alerts',      icon: AlertTriangle, label: 'Nurse Alert Center'   },
  { id: 'ai',          icon: Bot,           label: 'AI Assistant'         },
  { id: 'reports',     icon: FileText,      label: 'Reports'              },
  // ── New PPT Modules ───────────────────────────────────────────────────
  { id: 'medical',     icon: ClipboardList, label: 'Medical Records'      },
  { id: 'lab',         icon: FlaskConical,  label: 'Lab Reports'          },
  { id: 'vitals',      icon: Activity,      label: 'Vital Signs'          },
  { id: 'qopt',        icon: Zap,           label: 'Query Optimization'   },
  { id: 'crec',        icon: Star,          label: 'Clinical Recs'        },
  { id: 'alertcenter', icon: AlertTriangle, label: 'Alert Center'         },
  { id: 'doctor',      icon: Stethoscope,   label: 'Doctor Dashboard'     },
  { id: 'staff',       icon: Users,         label: 'Staff Dashboard'      },
  { id: 'admin',       icon: Shield,        label: 'Admin Dashboard'      },
  { id: 'repo',        icon: Database,      label: 'Data Repository'      },
  { id: 'trends',      icon: TrendingUp,    label: 'Statistical Trends'   },
  { id: 'kmeans',      icon: Brain,         label: 'K-Means Clustering'   },
]

function Sidebar({ active, setActive, user, onLogout, alertCount }) {
  return (
    <aside className="fixed top-0 left-0 h-screen w-64 flex flex-col z-50"
           style={{
             background: 'rgba(5,11,24,0.97)',
             borderRight: '1px solid rgba(0,212,255,0.1)',
             backdropFilter: 'blur(20px)',
           }}>
      {/* Sidebar top glow */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: '1px',
        background: 'linear-gradient(90deg, transparent, rgba(0,212,255,0.6), transparent)',
        pointerEvents: 'none',
      }} />

      {/* Logo */}
      <div className="p-5 border-b" style={{ borderColor: 'rgba(0,212,255,0.08)' }}>
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center"
               style={{ background: 'linear-gradient(135deg,#00D4FF,#0066FF)', boxShadow: '0 4px 20px rgba(0,212,255,0.4)' }}>
            <Activity className="w-6 h-6 text-white" />
          </div>
          <div>
            <p className="font-black text-white text-xl leading-none tracking-tight text-gradient">MQX</p>
            <p className="text-xs mt-0.5" style={{ color: '#4A6480' }}>Clinical Intelligence</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(item => {
          const Icon = item.icon
          return (
            <button key={item.id} onClick={() => setActive(item.id)}
              className={`sidebar-item w-full ${active === item.id ? 'active' : ''}`}>
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span className="flex-1 text-left">{item.label}</span>
              {item.id === 'alerts' && alertCount > 0 && (
                <span className="badge-critical px-1.5 py-0.5 text-xs animate-heartbeat">{alertCount}</span>
              )}
            </button>
          )
        })}
      </nav>

      {/* User */}
      <div className="p-4 border-t" style={{ borderColor: 'rgba(0,212,255,0.08)' }}>
        <div className="flex items-center gap-3 mb-3 px-2">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold text-white"
               style={{ background: 'linear-gradient(135deg,#00D4FF,#0066FF)', boxShadow: '0 2px 10px rgba(0,212,255,0.3)' }}>
            {user.name?.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-white truncate">{user.name}</p>
            <p className="text-xs" style={{ color: '#4A6480' }}>{user.role}</p>
          </div>
        </div>
        <button onClick={onLogout} className="btn-ghost w-full flex items-center gap-2 justify-center text-sm">
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>
    </aside>
  )
}


// ════════════════════════════════════════════════════════════════════════════
// DASHBOARD
// ════════════════════════════════════════════════════════════════════════════
function Dashboard() {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    api.get('/dashboard/stats').then(r => setStats(r.data)).catch(() => {})
  }, [])

  if (!stats) return <Loader text="Loading dashboard…" />

  const statCards = [
    { label: 'Total Patients',   value: stats.patients,   icon: Users,     color: CYAN,  sub: `${stats.active} active` },
    { label: 'Critical Cases',   value: stats.critical,   icon: AlertTriangle, color: RED,   sub: 'Immediate care' },
    { label: 'Active Doctors',   value: stats.doctors,    icon: Stethoscope, color: GREEN, sub: 'On duty' },
    { label: 'Active Nurses',    value: stats.nurses,     icon: Heart,     color: AMBER, sub: 'On shift' },
    { label: 'Wards',            value: stats.wards,      icon: BedDouble, color: PURPLE, sub: 'Total units' },
    { label: 'Unresolved Alerts',value: stats.alerts,     icon: Zap,       color: RED,   sub: 'Pending action' },
    { label: 'High Risk',        value: stats.high_risk,  icon: TrendingUp, color: AMBER, sub: 'ML predicted' },
    { label: 'Discharged',       value: stats.discharged, icon: CheckCircle, color: GREEN, sub: 'This period' },
  ]

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h2 className="text-2xl font-bold text-white">Hospital Intelligence Dashboard</h2>
        <p className="text-mqx-500 text-sm mt-1">Real-time clinical metrics • MQX Platform</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map(card => {
          const Icon = card.icon
          return (
            <div key={card.label} className="stat-card">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-mqx-500 text-xs font-medium uppercase tracking-wider">{card.label}</p>
                  <p className="text-3xl font-bold mt-1" style={{ color: card.color }}>{card.value}</p>
                  <p className="text-mqx-500 text-xs mt-1">{card.sub}</p>
                </div>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                     style={{ background: `${card.color}18` }}>
                  <Icon className="w-5 h-5" style={{ color: card.color }} />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Disease Distribution */}
        <div className="glass p-5">
          <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-mqx-cyan" /> Disease Distribution
          </h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie data={stats.disease_dist} dataKey="count" nameKey="name"
                   cx="50%" cy="50%" outerRadius={90} innerRadius={50}
                   paddingAngle={3} label={({ name, percent }) => `${name?.split(' ')[0]} ${(percent * 100).toFixed(0)}%`}
                   labelLine={false}>
                {stats.disease_dist.map((_, i) => (
                  <Cell key={i} fill={PIE_CLR[i % PIE_CLR.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: '#1E293B', border: '1px solid #06B6D4', borderRadius: 8 }}
                       labelStyle={{ color: '#F1F5F9' }} itemStyle={{ color: '#94A3B8' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Patient Status */}
        <div className="glass p-5">
          <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
            <Activity className="w-4 h-4 text-mqx-cyan" /> Patient Status Overview
          </h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={[
              { name: 'Active',    count: stats.active,     fill: GREEN },
              { name: 'Critical',  count: stats.critical,   fill: RED   },
              { name: 'Discharged',count: stats.discharged, fill: AMBER },
            ]} barSize={40}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="name" stroke="#64748B" tick={{ fill: '#94A3B8', fontSize: 12 }} />
              <YAxis stroke="#64748B" tick={{ fill: '#94A3B8', fontSize: 12 }} />
              <Tooltip contentStyle={{ background: '#1E293B', border: `1px solid ${CYAN}`, borderRadius: 8 }}
                       labelStyle={{ color: '#F1F5F9' }} itemStyle={{ color: '#94A3B8' }} />
              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {[GREEN, RED, AMBER].map((color, i) => <Cell key={i} fill={color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// PATIENT REGISTRY
// ════════════════════════════════════════════════════════════════════════════
function PatientRegistry() {
  const [patients, setPatients] = useState([])
  const [total, setTotal]       = useState(0)
  const [execMs, setExecMs]     = useState(0)
  const [page, setPage]         = useState(1)
  const [search, setSearch]     = useState('')
  const [statusF, setStatusF]   = useState('')
  const [loading, setLoading]   = useState(false)
  const [selected, setSelected] = useState(null)
  const [vitals, setVitals]     = useState([])
  const [showAdd, setShowAdd]   = useState(false)
  const [newForm, setNewForm]   = useState({ name:'', age:'', gender:'Male', diagnosis:'', blood_group:'O+', guardian_name:'', guardian_phone:'', guardian_relation:'Family' })
  const [addVital, setAddVital] = useState(false)
  const [vForm, setVForm]       = useState({ heart_rate:'75', bp_systolic:'120', bp_diastolic:'80', spo2:'98', blood_sugar:'100', temperature:'37.0', respiratory_rate:'16' })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/patients', { params: { page, size: 15, q: search, status: statusF } })
      setPatients(data.patients); setTotal(data.total); setExecMs(data.execution_ms)
    } finally { setLoading(false) }
  }, [page, search, statusF])

  useEffect(() => { load() }, [load])

  const loadVitals = async pid => {
    const { data } = await api.get(`/patients/${pid}/vitals`)
    setVitals(data)
  }

  const openPatient = async p => {
    setSelected(p); await loadVitals(p.id)
  }

  const createPatient = async e => {
    e.preventDefault()
    await api.post('/patients', newForm)
    setShowAdd(false); load()
  }

  const submitVital = async e => {
    e.preventDefault()
    await api.post(`/patients/${selected.id}/vitals`, vForm)
    setAddVital(false); await loadVitals(selected.id)
  }

  const downloadReport = async pid => {
    const resp = await api.get(`/reports/download/patient?patient_id=${pid}`, { responseType: 'blob' })
    const url  = URL.createObjectURL(resp.data)
    const a    = document.createElement('a'); a.href = url; a.download = `patient_${pid}_report.pdf`; a.click()
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white">Patient Registry</h2>
          <p className="text-mqx-500 text-sm mt-0.5">{total} patients • Query: {execMs}ms</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-cyan flex items-center gap-2">
          <User className="w-4 h-4" /> Add Patient
        </button>
      </div>

      {/* Filters */}
      <div className="glass p-4 flex flex-wrap gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-48">
          <Search className="w-4 h-4 text-mqx-500 flex-shrink-0" />
          <input className="input-field" placeholder="Search name or diagnosis…"
            value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
        </div>
        <select className="input-field w-40"
          value={statusF} onChange={e => { setStatusF(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          <option>Active</option><option>Critical</option><option>Discharged</option>
        </select>
        <button onClick={load} className="btn-ghost flex items-center gap-2">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      {/* Table */}
      <div className="glass overflow-x-auto">
        <table className="mqx-table">
          <thead><tr>
            <th>Patient</th><th>Age/Gender</th><th>Diagnosis</th>
            <th>Doctor</th><th>Ward</th><th>Status</th><th>Actions</th>
          </tr></thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="text-center py-10 text-mqx-500">Loading…</td></tr>
            ) : patients.map(p => (
              <tr key={p.id} className="cursor-pointer" onClick={() => openPatient(p)}>
                <td>
                  <div className="font-medium text-white">{p.name}</div>
                  <div className="text-xs text-mqx-500">#{p.id}</div>
                </td>
                <td>{p.age} / {p.gender}</td>
                <td className="max-w-32 truncate">{p.diagnosis || '—'}</td>
                <td>{p.doctor || '—'}</td>
                <td>{p.ward || '—'}</td>
                <td><Badge status={p.status} /></td>
                <td onClick={e => e.stopPropagation()}>
                  <button onClick={() => downloadReport(p.id)}
                    className="btn-ghost px-2 py-1 text-xs flex items-center gap-1">
                    <Download className="w-3 h-3" /> PDF
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between text-sm text-mqx-500">
        <span>Page {page} • {total} total</span>
        <div className="flex gap-2">
          <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="btn-ghost px-3 py-1.5 text-xs">Prev</button>
          <button disabled={page * 15 >= total} onClick={() => setPage(p => p + 1)} className="btn-ghost px-3 py-1.5 text-xs">Next</button>
        </div>
      </div>

      {/* Patient detail panel */}
      {selected && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="glass w-full max-w-2xl max-h-[90vh] overflow-y-auto animate-fade-in">
            <div className="p-5 border-b flex items-center justify-between" style={{ borderColor: 'rgba(6,182,212,0.1)' }}>
              <div>
                <h3 className="font-bold text-white text-lg">{selected.name}</h3>
                <p className="text-mqx-500 text-xs">{selected.diagnosis} • {selected.ward}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setAddVital(true)} className="btn-cyan text-xs px-3 py-1.5">+ Vitals</button>
                <button onClick={() => downloadReport(selected.id)} className="btn-ghost text-xs px-3 py-1.5 flex items-center gap-1">
                  <Download className="w-3 h-3" /> PDF
                </button>
                <button onClick={() => setSelected(null)} className="btn-ghost p-1.5"><X className="w-4 h-4" /></button>
              </div>
            </div>
            <div className="p-5 space-y-5">
              {/* Info grid */}
              <div className="grid grid-cols-2 gap-3 text-sm">
                {[
                  ['Age', `${selected.age} years`], ['Gender', selected.gender],
                  ['Blood Group', selected.blood_group], ['Status', selected.status],
                  ['Doctor', selected.doctor], ['Ward / Bed', `${selected.ward} / ${selected.bed}`],
                  ['Admission', selected.admission_date?.slice(0,10)],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-lg p-3" style={{ background: 'rgba(30,41,59,0.5)' }}>
                    <p className="text-mqx-500 text-xs uppercase">{k}</p>
                    <p className="text-white font-medium mt-0.5">{v || '—'}</p>
                  </div>
                ))}
              </div>

              {/* Vitals chart */}
              {vitals.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-mqx-cyan mb-3">Vital Signs Trend</h4>
                  <ResponsiveContainer width="100%" height={160}>
                    <LineChart data={[...vitals].reverse().slice(-10)}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                      <XAxis dataKey="recorded_at"
                        tickFormatter={v => v?.slice(11, 16)} stroke="#64748B"
                        tick={{ fill: '#94A3B8', fontSize: 10 }} />
                      <YAxis stroke="#64748B" tick={{ fill: '#94A3B8', fontSize: 10 }} />
                      <Tooltip contentStyle={{ background:'#1E293B', border:`1px solid ${CYAN}`, borderRadius:8, fontSize:11 }}
                               labelStyle={{ color:'#F1F5F9' }} itemStyle={{ color:'#94A3B8' }} />
                      <Legend wrapperStyle={{ fontSize: 10 }} />
                      <Line type="monotone" dataKey="heart_rate"  stroke={RED}   dot={false} name="HR" strokeWidth={2} />
                      <Line type="monotone" dataKey="bp_systolic" stroke={AMBER} dot={false} name="BP Sys" strokeWidth={2} />
                      <Line type="monotone" dataKey="spo2"        stroke={GREEN} dot={false} name="SpO2" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>

                  {/* Vitals table */}
                  <div className="mt-3 overflow-x-auto rounded-lg">
                    <table className="mqx-table text-xs">
                      <thead><tr>
                        <th>Time</th><th>HR</th><th>BP</th><th>Sugar</th><th>Temp</th><th>SpO2</th><th>NEWS2</th><th>Status</th>
                      </tr></thead>
                      <tbody>
                        {vitals.slice(0, 8).map(v => (
                          <tr key={v.id}>
                            <td>{v.recorded_at?.slice(11,16)}</td>
                            <td>{v.heart_rate}</td>
                            <td>{v.bp_systolic}/{v.bp_diastolic}</td>
                            <td>{v.blood_sugar}</td>
                            <td>{v.temperature}°C</td>
                            <td>{v.spo2}%</td>
                            <td>{v.news2_score}</td>
                            <td><Badge status={v.status} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Add Vitals form */}
            {addVital && (
              <form onSubmit={submitVital} className="p-5 border-t space-y-3" style={{ borderColor: 'rgba(6,182,212,0.1)' }}>
                <h4 className="font-semibold text-mqx-cyan text-sm">Record New Vitals</h4>
                <div className="grid grid-cols-2 gap-3">
                  {[['heart_rate','Heart Rate (bpm)'],['bp_systolic','BP Systolic'],['bp_diastolic','BP Diastolic'],
                    ['spo2','SpO2 (%)'],['blood_sugar','Blood Sugar'],['temperature','Temp (°C)'],['respiratory_rate','Resp. Rate']].map(([k,l]) => (
                    <div key={k}>
                      <label className="text-xs text-mqx-500 mb-1 block">{l}</label>
                      <input type="number" step="0.1" className="input-field text-xs"
                        value={vForm[k]} onChange={e => setVForm(f => ({ ...f, [k]: e.target.value }))} />
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <button type="submit" className="btn-cyan text-xs px-4 py-2">Save Vitals</button>
                  <button type="button" onClick={() => setAddVital(false)} className="btn-ghost text-xs px-4 py-2">Cancel</button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Add Patient Modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="glass w-full max-w-lg animate-fade-in">
            <div className="p-5 border-b flex items-center justify-between" style={{ borderColor: 'rgba(6,182,212,0.1)' }}>
              <h3 className="font-bold text-white">Register New Patient</h3>
              <button onClick={() => setShowAdd(false)} className="btn-ghost p-1.5"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={createPatient} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {[['name','Full Name'],['age','Age'],['diagnosis','Diagnosis'],['blood_group','Blood Group'],
                  ['guardian_name','Guardian Name'],['guardian_phone','Guardian Phone']].map(([k,l]) => (
                  <div key={k} className={k === 'name' || k === 'diagnosis' ? 'col-span-2' : ''}>
                    <label className="text-xs text-mqx-500 mb-1 block">{l}</label>
                    <input className="input-field text-sm" required={['name','age'].includes(k)}
                      value={newForm[k]} onChange={e => setNewForm(f => ({ ...f, [k]: e.target.value }))} />
                  </div>
                ))}
                <div>
                  <label className="text-xs text-mqx-500 mb-1 block">Gender</label>
                  <select className="input-field text-sm"
                    value={newForm.gender} onChange={e => setNewForm(f => ({ ...f, gender: e.target.value }))}>
                    <option>Male</option><option>Female</option><option>Other</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button type="submit" className="btn-cyan flex-1">Register Patient</button>
                <button type="button" onClick={() => setShowAdd(false)} className="btn-ghost flex-1">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// QUERY PROCESSING
// ════════════════════════════════════════════════════════════════════════════
function QueryProcessing() {
  const [benchData,  setBenchData]  = useState(null)
  const [searchRes,  setSearchRes]  = useState(null)
  const [queryType,  setQueryType]  = useState('all')
  const [logs,       setLogs]       = useState([])
  const [loading,    setLoading]    = useState(false)
  const [benchLoad,  setBenchLoad]  = useState(false)

  const QUERIES = [
    { id: 'all',      label: 'All Patients',     icon: '🗂️'  },
    { id: 'icu',      label: 'ICU Patients',      icon: '🏥'  },
    { id: 'diabetic', label: 'Diabetic',           icon: '🩸'  },
    { id: 'high_risk',label: 'High Risk (ML)',     icon: '⚠️'  },
    { id: 'bp_high',  label: 'BP > 150 mmHg',     icon: '❤️'  },
    { id: 'critical', label: 'Critical Status',    icon: '🚨'  },
    { id: 'dr_sharma',label: 'Dr. Sharma\'s Patients', icon: '👨‍⚕️' },
  ]

  const runSearch = async qt => {
    setQueryType(qt); setLoading(true)
    try {
      const { data } = await api.get('/queries/search', { params: { type: qt } })
      setSearchRes(data)
      const { data: logs } = await api.get('/queries/logs')
      setLogs(logs)
    } finally { setLoading(false) }
  }

  const runBenchmark = async () => {
    setBenchLoad(true)
    try {
      const { data } = await api.get('/queries/benchmark')
      setBenchData(data)
    } finally { setBenchLoad(false) }
  }

  useEffect(() => {
    runSearch('all')
    api.get('/queries/logs').then(r => setLogs(r.data)).catch(() => {})
  }, [])

  const benchChartData = benchData ? Object.entries(benchData.benchmark).map(([name, ms]) => ({ name, ms })) : []

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Database className="w-6 h-6 text-mqx-cyan" /> Query Processing Engine
        </h2>
        <p className="text-mqx-500 text-sm mt-1">B+ Tree · Hash Index · Sequential Scan benchmarks</p>
      </div>

      {/* Predefined query buttons */}
      <div className="glass p-5">
        <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">Predefined Clinical Queries</h3>
        <div className="flex flex-wrap gap-2">
          {QUERIES.map(q => (
            <button key={q.id} onClick={() => runSearch(q.id)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                queryType === q.id
                  ? 'text-white shadow-lg' : 'btn-ghost'
              }`}
              style={queryType === q.id ? { background: 'linear-gradient(135deg,#06B6D4,#1E40AF)' } : {}}>
              {q.icon} {q.label}
            </button>
          ))}
        </div>
        {searchRes && (
          <div className="mt-4 flex items-center gap-4 text-sm">
            <span className="text-mqx-cyan font-semibold">{searchRes.count} results</span>
            <span className="text-mqx-500">Execution: <span className="text-white font-mono">{searchRes.execution_ms}ms</span></span>
            <div className="h-2 flex-1 rounded-full bg-mqx-800 overflow-hidden">
              <div className="progress-fill bg-mqx-cyan h-full" style={{ width: `${Math.min(100, searchRes.execution_ms * 10)}%` }} />
            </div>
          </div>
        )}
      </div>

      {/* Results table */}
      {searchRes?.patients?.length > 0 && (
        <div className="glass overflow-x-auto">
          <table className="mqx-table">
            <thead><tr>
              <th>Patient</th><th>Age/Gender</th><th>Diagnosis</th><th>Doctor</th><th>Ward</th><th>Status</th>
            </tr></thead>
            <tbody>
              {searchRes.patients.map(p => (
                <tr key={p.id}>
                  <td><div className="font-medium text-white">{p.name}</div><div className="text-xs text-mqx-500">#{p.id}</div></td>
                  <td>{p.age}/{p.gender}</td>
                  <td className="max-w-40 truncate">{p.diagnosis}</td>
                  <td>{p.doctor}</td>
                  <td>{p.ward}</td>
                  <td><Badge status={p.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Indexing Benchmark */}
      <div className="glass p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-semibold text-white flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-400" /> Index Performance Benchmark
            </h3>
            <p className="text-mqx-500 text-xs mt-1">10,000 synthetic records • 500 queries</p>
          </div>
          <button onClick={runBenchmark} disabled={benchLoad} className="btn-cyan flex items-center gap-2 text-sm">
            <FlaskConical className="w-4 h-4" />
            {benchLoad ? 'Running…' : 'Run Benchmark'}
          </button>
        </div>

        {benchData && (
          <div className="space-y-5">
            {/* Chart */}
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={benchChartData} barSize={50}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="name" stroke="#64748B" tick={{ fill: '#94A3B8', fontSize: 12 }} />
                <YAxis stroke="#64748B" tick={{ fill: '#94A3B8', fontSize: 12 }} label={{ value: 'ms', fill: '#64748B', position: 'insideLeft' }} />
                <Tooltip contentStyle={{ background:'#1E293B', border:`1px solid ${CYAN}`, borderRadius:8 }}
                         formatter={(v) => [`${v} ms`, 'Execution Time']} />
                <Bar dataKey="ms" radius={[6,6,0,0]}>
                  {benchChartData.map((_, i) => <Cell key={i} fill={[RED, CYAN, GREEN][i]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>

            {/* Speedup cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {Object.entries(benchData.benchmark).map(([name, ms], i) => (
                <div key={name} className="rounded-xl p-4 text-center" style={{ background: 'rgba(30,41,59,0.5)' }}>
                  <p className="text-xs text-mqx-500 mb-1">{name}</p>
                  <p className="text-2xl font-bold font-mono" style={{ color: [RED,CYAN,GREEN][i] }}>{ms}ms</p>
                </div>
              ))}
              <div className="rounded-xl p-4 text-center" style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)' }}>
                <p className="text-xs text-green-400 mb-1">Hash vs Seq Speedup</p>
                <p className="text-2xl font-bold font-mono text-green-400">{benchData.speedup.hash_vs_seq}×</p>
              </div>
            </div>

            {/* Clinical query timing */}
            <div>
              <h4 className="text-sm font-semibold text-mqx-500 mb-2">Clinical Filter Query Timing</h4>
              <div className="space-y-2">
                {Object.entries(benchData.clinical_queries).map(([label, info]) => (
                  <div key={label} className="flex items-center gap-3 text-sm">
                    <span className="text-mqx-500 w-40 flex-shrink-0">{label}</span>
                    <span className="text-white font-mono text-xs">{info.time_ms}ms</span>
                    <span className="text-mqx-500 text-xs">({info.count} matches)</span>
                    <div className="flex-1 h-1.5 rounded-full bg-mqx-800">
                      <div className="h-full rounded-full bg-mqx-cyan" style={{ width: `${Math.min(100, info.time_ms * 50)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {!benchData && !benchLoad && (
          <p className="text-center text-mqx-500 py-8 text-sm">Click "Run Benchmark" to compare indexing strategies</p>
        )}
      </div>

      {/* Query Log */}
      {logs.length > 0 && (
        <div className="glass p-5">
          <h3 className="font-semibold text-white mb-3 text-sm uppercase tracking-wider">Query Execution Log</h3>
          <div className="space-y-1 max-h-48 overflow-y-auto">
            {logs.slice(0, 20).map(l => (
              <div key={l.id} className="flex items-center gap-3 text-xs py-1.5 border-b" style={{ borderColor: 'rgba(100,116,139,0.1)' }}>
                <span className="text-mqx-500 font-mono w-28 flex-shrink-0">{l.time?.slice(11,19)}</span>
                <span className="px-1.5 py-0.5 rounded text-xs" style={{ background: 'rgba(6,182,212,0.1)', color: CYAN }}>{l.type}</span>
                <span className="text-white flex-1 truncate">{l.query}</span>
                <span className="font-mono text-green-400">{l.ms}ms</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// PREDICTIVE ANALYTICS
// ════════════════════════════════════════════════════════════════════════════
function Analytics() {
  const [models,    setModels]    = useState(null)
  const [predResult, setPredResult] = useState(null)
  const [form, setForm] = useState({
    age: 55, heart_rate: 95, bp_systolic: 155, bp_diastolic: 95,
    blood_sugar: 220, temperature: 37.8, spo2: 94, respiratory_rate: 20,
    diagnosis: 'Hypertension',
  })
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    api.get('/analytics/models').then(r => setModels(r.data)).catch(() => {})
  }, [])

  const predict = async e => {
    e.preventDefault(); setLoading(true)
    try {
      const { data } = await api.post('/analytics/predict', form)
      setPredResult(data)
    } finally { setLoading(false) }
  }

  const accData = models ? Object.entries(models).map(([name, acc]) => ({ name: name.replace(' Classifier',''), acc })) : []
  const riskColor = predResult?.risk_level === 'High' ? RED : predResult?.risk_level === 'Medium' ? AMBER : GREEN

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Brain className="w-6 h-6 text-mqx-cyan" /> Predictive Analytics Engine
        </h2>
        <p className="text-mqx-500 text-sm mt-1">Scikit-Learn ML models • Real-time risk classification</p>
      </div>

      {/* Model Accuracy */}
      {models && (
        <div className="glass p-5">
          <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">Model Training Accuracy</h3>
          <div className="grid grid-cols-3 gap-4 mb-5">
            {accData.map((m, i) => (
              <div key={m.name} className="text-center rounded-xl p-4" style={{ background: 'rgba(30,41,59,0.5)' }}>
                <p className="text-mqx-500 text-xs mb-2">{m.name}</p>
                <p className="text-3xl font-bold" style={{ color: [GREEN, CYAN, AMBER][i] }}>{m.acc}%</p>
                <div className="progress-bar mt-2">
                  <div className="progress-fill" style={{ width: `${m.acc}%`, background: [GREEN, CYAN, AMBER][i] }} />
                </div>
              </div>
            ))}
          </div>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={accData} barSize={40}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="name" stroke="#64748B" tick={{ fill: '#94A3B8', fontSize: 11 }} />
              <YAxis domain={[0, 100]} stroke="#64748B" tick={{ fill: '#94A3B8', fontSize: 11 }} />
              <Tooltip contentStyle={{ background:'#1E293B', border:`1px solid ${CYAN}`, borderRadius:8 }}
                       formatter={(v) => [`${v}%`, 'Accuracy']} />
              <Bar dataKey="acc" radius={[6,6,0,0]}>
                {accData.map((_, i) => <Cell key={i} fill={[GREEN,CYAN,AMBER][i]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Risk Predictor form */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass p-5">
          <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">Patient Risk Predictor</h3>
          <form onSubmit={predict} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              {[
                ['age', 'Age'], ['heart_rate', 'Heart Rate'],
                ['bp_systolic', 'BP Systolic'], ['bp_diastolic', 'BP Diastolic'],
                ['blood_sugar', 'Blood Sugar'], ['temperature', 'Temperature'],
                ['spo2', 'SpO2 (%)'], ['respiratory_rate', 'Resp. Rate'],
              ].map(([k, l]) => (
                <div key={k}>
                  <label className="text-xs text-mqx-500 mb-1 block">{l}</label>
                  <input type="number" step="0.1" className="input-field text-sm"
                    value={form[k]} onChange={e => setForm(f => ({ ...f, [k]: parseFloat(e.target.value) }))} />
                </div>
              ))}
            </div>
            <div>
              <label className="text-xs text-mqx-500 mb-1 block">Primary Diagnosis</label>
              <input className="input-field text-sm" value={form.diagnosis}
                onChange={e => setForm(f => ({ ...f, diagnosis: e.target.value }))} />
            </div>
            <button type="submit" disabled={loading} className="btn-cyan w-full py-2.5 flex items-center justify-center gap-2">
              <Brain className="w-4 h-4" />
              {loading ? 'Analysing…' : 'Run Risk Analysis'}
            </button>
          </form>
        </div>

        {/* Prediction result */}
        <div className="glass p-5">
          <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">Risk Assessment Result</h3>
          {predResult ? (
            <div className="space-y-5 animate-fade-in">
              {/* Risk gauge */}
              <div className="text-center">
                <div className="inline-flex flex-col items-center justify-center w-36 h-36 rounded-full border-4"
                     style={{ borderColor: riskColor, background: `${riskColor}15` }}>
                  <p className="text-4xl font-bold" style={{ color: riskColor }}>{predResult.risk_score}</p>
                  <p className="text-sm text-mqx-500 mt-1">Risk Score</p>
                </div>
                <p className="mt-3 text-xl font-bold" style={{ color: riskColor }}>{predResult.risk_level} Risk</p>
              </div>

              {/* Per-model predictions */}
              <div className="space-y-2">
                <p className="text-xs text-mqx-500 uppercase font-semibold">Model Predictions</p>
                {Object.entries(predResult.models).map(([mname, info]) => (
                  <div key={mname} className="flex items-center justify-between px-3 py-2 rounded-lg text-sm"
                       style={{ background: 'rgba(30,41,59,0.5)' }}>
                    <span className="text-mqx-500">{mname}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-white">{info.prediction}</span>
                      <span className="text-xs text-mqx-500">{info.accuracy}%</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Complications */}
              <div>
                <p className="text-xs text-mqx-500 uppercase font-semibold mb-2">Predicted Complications</p>
                <div className="space-y-1">
                  {predResult.complications.map(c => (
                    <div key={c} className="flex items-center gap-2 text-sm px-3 py-2 rounded-lg"
                         style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.15)' }}>
                      <AlertTriangle className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />
                      <span className="text-white">{c}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-mqx-500 text-sm gap-3">
              <Brain className="w-12 h-12 opacity-30" />
              <p>Configure patient vitals and run risk analysis</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// ALERTS
// ════════════════════════════════════════════════════════════════════════════
function AlertCenter() {
  const [alerts,  setAlerts]  = useState([])
  const [filter,  setFilter]  = useState('Unresolved')
  const [loading, setLoading] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/alerts', { params: { status: filter === 'All' ? '' : filter } })
      setAlerts(data)
    } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [filter])

  const resolve = async id => {
    await api.put(`/alerts/${id}`)
    load()
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <AlertTriangle className="w-6 h-6 text-red-400" /> Nurse Alert Center
          </h2>
          <p className="text-mqx-500 text-sm mt-1">{alerts.filter(a => a.status === 'Unresolved').length} unresolved alerts</p>
        </div>
        <div className="flex gap-2">
          {['Unresolved', 'Resolved', 'All'].map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                filter === f ? 'text-white' : 'btn-ghost'
              }`}
              style={filter === f ? { background: 'linear-gradient(135deg,#06B6D4,#1E40AF)' } : {}}>
              {f}
            </button>
          ))}
          <button onClick={load} className="btn-ghost p-2"><RefreshCw className="w-4 h-4" /></button>
        </div>
      </div>

      <div className="space-y-3">
        {loading && <p className="text-center text-mqx-500 py-10">Loading alerts…</p>}
        {!loading && alerts.length === 0 && (
          <div className="glass p-12 text-center">
            <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-3 opacity-70" />
            <p className="text-mqx-500">No {filter.toLowerCase()} alerts</p>
          </div>
        )}
        {alerts.map(a => (
          <div key={a.id} className={`glass p-4 flex items-start gap-4 transition-all ${
            a.status === 'Unresolved' ? 'glow-red border-red-500/20' : ''
          }`}>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
              a.status === 'Unresolved' ? 'bg-red-500/20' : 'bg-green-500/20'
            }`}>
              {a.status === 'Unresolved'
                ? <Zap className="w-5 h-5 text-red-400 alert-pulse" />
                : <CheckCircle className="w-5 h-5 text-green-400" />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-white text-sm">{a.patient}</span>
                <Badge status={a.status} />
                <span className="text-xs text-mqx-500 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {a.created_at?.slice(0, 16).replace('T', ' ')}
                </span>
              </div>
              <p className="text-red-300 text-xs font-medium mt-0.5">{a.type}</p>
              <p className="text-mqx-500 text-sm mt-1">{a.message}</p>
            </div>
            {a.status === 'Unresolved' && (
              <button onClick={() => resolve(a.id)} className="btn-ghost text-xs px-3 py-1.5 flex-shrink-0 flex items-center gap-1">
                <CheckCircle className="w-3.5 h-3.5" /> Resolve
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// AI ASSISTANT
// ════════════════════════════════════════════════════════════════════════════
function AIAssistant() {
  const [messages, setMessages] = useState([
    { sender: 'assistant', text: 'Hello! I\'m MQX AI Clinical Assistant. I can answer questions about patients, wards, alerts, risk scores, and more. How can I help?', time: new Date() }
  ])
  const [input,   setInput]   = useState('')
  const [loading, setLoading] = useState(false)
  const [source,  setSource]  = useState('')
  const bottomRef = useRef(null)

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const send = async e => {
    e.preventDefault()
    if (!input.trim() || loading) return
    const userMsg = input.trim(); setInput('')
    setMessages(m => [...m, { sender: 'user', text: userMsg, time: new Date() }])
    setLoading(true)
    try {
      const { data } = await api.post('/ai/chat', { message: userMsg, session_id: 'mqx-default' })
      setMessages(m => [...m, { sender: 'assistant', text: data.response, time: new Date() }])
      setSource(data.source)
    } catch {
      setMessages(m => [...m, { sender: 'assistant', text: 'Sorry, I encountered an error. Please try again.', time: new Date() }])
    } finally { setLoading(false) }
  }

  const SUGGESTIONS = [
    'How many critical patients?', 'Show ward occupancy',
    'List high risk patients', 'Are there any unresolved alerts?',
    'How many doctors are active?', 'What is the risk summary?',
  ]

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] animate-fade-in">
      <div className="flex items-center justify-between mb-4 flex-shrink-0">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Bot className="w-6 h-6 text-mqx-cyan" /> MQX AI Clinical Assistant
          </h2>
          {source && <p className="text-mqx-500 text-xs mt-0.5">Powered by: {source}</p>}
        </div>
        <div className="px-3 py-1 rounded-full text-xs font-medium animate-pulse"
             style={{ background: 'rgba(16,185,129,0.1)', color: GREEN, border: '1px solid rgba(16,185,129,0.2)' }}>
          ● Online
        </div>
      </div>

      {/* Messages */}
      <div className="glass flex-1 overflow-y-auto p-5 space-y-4">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`}>
            {msg.sender === 'assistant' && (
              <div className="w-7 h-7 rounded-full flex items-center justify-center mr-2 flex-shrink-0 mt-0.5"
                   style={{ background: 'linear-gradient(135deg,#06B6D4,#1E40AF)' }}>
                <Bot className="w-4 h-4 text-white" />
              </div>
            )}
            <div className={msg.sender === 'user' ? 'chat-user' : 'chat-ai'}>
              <p className="leading-relaxed">{msg.text}</p>
              <p className="text-xs opacity-50 mt-1">{msg.time?.toLocaleTimeString?.()}</p>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="chat-ai flex items-center gap-2">
              <div className="flex gap-1">
                {[0,1,2].map(i => (
                  <div key={i} className="w-2 h-2 rounded-full bg-mqx-cyan opacity-60"
                       style={{ animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite` }} />
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Suggestions */}
      <div className="flex gap-2 mt-3 overflow-x-auto pb-1 flex-shrink-0">
        {SUGGESTIONS.map(s => (
          <button key={s} onClick={() => setInput(s)}
            className="flex-shrink-0 px-3 py-1.5 rounded-full text-xs transition-all duration-200 hover:border-mqx-cyan"
            style={{ background: 'rgba(30,41,59,0.6)', border: '1px solid rgba(100,116,139,0.2)', color: '#94A3B8' }}>
            {s}
          </button>
        ))}
      </div>

      {/* Input */}
      <form onSubmit={send} className="flex gap-3 mt-3 flex-shrink-0">
        <input className="input-field flex-1 py-3"
          placeholder="Ask about patients, vitals, wards, alerts…"
          value={input} onChange={e => setInput(e.target.value)} disabled={loading} />
        <button type="submit" disabled={loading || !input.trim()} className="btn-cyan px-5 py-3 flex items-center gap-2">
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// REPORTS
// ════════════════════════════════════════════════════════════════════════════
function Reports() {
  const [patientId, setPatientId] = useState('')
  const [downloading, setDownloading] = useState('')

  const download = async (type, pid) => {
    setDownloading(type)
    try {
      const url = pid ? `/api/reports/download/${type}?patient_id=${pid}` : `/api/reports/download/${type}`
      const resp = await api.get(url, { responseType: 'blob' })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(resp.data)
      link.download = `mqx_${type}_report.pdf`
      link.click()
    } catch (e) { alert('Report generation failed. Please ensure data exists.') }
    finally { setDownloading('') }
  }

  const REPORTS = [
    { type: 'patient', label: 'Patient Case History', desc: 'Individual vitals, prescriptions, medical records, and guardian info.', icon: User, needsPid: true, color: CYAN },
    { type: 'ward', label: 'Ward Occupancy', desc: 'All wards with current occupancy rates and capacity.', icon: BedDouble, color: GREEN },
    { type: 'doctor', label: 'Physician Workload', desc: 'Doctor profiles with patient counts and specialisations.', icon: Stethoscope, color: BLUE },
    { type: 'summary', label: 'Hospital Summary', desc: 'Executive overview of all metrics, alerts, and statistics.', icon: BarChart2, color: AMBER },
    { type: 'risk', label: 'Risk Classification', desc: 'ML-predicted risk scores for top 30 high-risk patients.', icon: Brain, color: RED },
  ]

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <FileText className="w-6 h-6 text-mqx-cyan" /> Report Generation
        </h2>
        <p className="text-mqx-500 text-sm mt-1">Professional ReportLab PDF clinical reports</p>
      </div>

      {/* Patient ID input */}
      <div className="glass p-4 flex items-center gap-3">
        <User className="w-4 h-4 text-mqx-500" />
        <input type="number" className="input-field w-48" placeholder="Patient ID (for patient report)"
          value={patientId} onChange={e => setPatientId(e.target.value)} />
        <p className="text-mqx-500 text-xs">Required for Patient Case History report</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {REPORTS.map(r => {
          const Icon = r.icon
          return (
            <div key={r.type} className="glass p-5 flex flex-col gap-4 transition-all hover:glow-cyan"
                 style={{ border: `1px solid ${r.color}20` }}>
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                     style={{ background: `${r.color}18` }}>
                  <Icon className="w-5 h-5" style={{ color: r.color }} />
                </div>
                <div>
                  <h3 className="font-semibold text-white text-sm">{r.label}</h3>
                  <p className="text-mqx-500 text-xs mt-1">{r.desc}</p>
                </div>
              </div>
              <button
                disabled={downloading === r.type || (r.needsPid && !patientId)}
                onClick={() => download(r.type, r.needsPid ? patientId : undefined)}
                className="btn-cyan flex items-center justify-center gap-2 text-sm py-2 disabled:opacity-50 disabled:cursor-not-allowed">
                <Download className="w-4 h-4" />
                {downloading === r.type ? 'Generating…' : 'Download PDF'}
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── Loader ─────────────────────────────────────────────────────────────────
function Loader({ text = 'Loading…' }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-mqx-500 gap-3">
      <div className="w-8 h-8 border-2 border-mqx-cyan border-t-transparent rounded-full animate-spin" />
      <p className="text-sm">{text}</p>
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// MAIN APP
// ════════════════════════════════════════════════════════════════════════════
export default function App() {
  const [user,    setUser]    = useState(null)
  const [active,  setActive]  = useState('dashboard')
  const [alerts,  setAlerts]  = useState(0)

  useEffect(() => {
    const token = localStorage.getItem('mqx_token')
    if (token) {
      // Decode JWT payload (base64)
      try {
        const payload = JSON.parse(atob(token.split('.')[1]))
        setUser({ role: payload.role, name: payload.name, id: payload.sub })
      } catch {}
    }
  }, [])

  useEffect(() => {
    if (!user) return
    const fetch = () => api.get('/alerts', { params: { status: 'Unresolved' } })
      .then(r => setAlerts(r.data.length)).catch(() => {})
    fetch()
    const interval = setInterval(fetch, 30_000)
    return () => clearInterval(interval)
  }, [user])

  const logout = () => {
    localStorage.removeItem('mqx_token')
    setUser(null)
  }

  if (!user) return <LoginPage onLogin={setUser} />

  const PANELS = {
    // ── Existing Core Modules ──────────────────────────────────────────
    dashboard:   <Dashboard />,
    patients:    <PatientRegistry />,
    queries:     <QueryProcessing />,
    analytics:   <Analytics />,
    alerts:      <AlertCenter />,
    ai:          <AIAssistant />,
    reports:     <Reports />,
    // ── New PPT Modules ───────────────────────────────────────────────
    medical:     <MedicalRecords />,
    lab:         <LabReports />,
    vitals:      <VitalSigns />,
    qopt:        <QueryOptimization />,
    crec:        <ClinicalRecommendations />,
    alertcenter: <CentralizedAlertCenter />,
    doctor:      <DoctorDashboard user={user} />,
    staff:       <StaffDashboard />,
    admin:       <AdminDashboard />,
    repo:        <DataRepository />,
    trends:      <StatisticalTrends />,
    kmeans:      <KMeansClustering />,
  }

  return (
    <div className="flex min-h-screen bg-mqx-950 relative">
      <ParticleCanvas />
      <div className="bg-grid-pattern" style={{ zIndex: 0 }} />
      <Sidebar active={active} setActive={setActive} user={user} onLogout={logout} alertCount={alerts} />
      <main className="flex-1 ml-64 p-6 overflow-y-auto min-h-screen relative z-10">
        {PANELS[active] || <Dashboard />}
      </main>
    </div>
  )
}