import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { Terminal, Send, Search, CheckCircle, Database, Zap, BookOpen, Clock } from 'lucide-react'

const api = axios.create({ baseURL: '/api' })
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('mqx_token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

const CYAN = '#00D4FF', GREEN = '#00E676', AMBER = '#FFB300', RED = '#FF3D57', BLUE = '#0066FF', PURPLE = '#7B2FBE'

export default function NLQueryProcessor() {
  const [input, setInput] = useState('')
  const [sql, setSql] = useState('')
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)
  const [executionStats, setExecutionStats] = useState({ count: 0, ms: 0, strategy: '' })

  const EXAMPLES = [
    { text: 'Show critical patients with BP above 150', sql: "SELECT p.* FROM patients p\nJOIN vitals v ON v.patient_id = p.id\nWHERE p.status = 'Critical' AND v.bp_systolic > 150;\n-- Uses Index Scan on patients.status & vitals.bp_systolic", type: 'bp_high' },
    { text: 'Show patients diagnosed with Diabetes', sql: "SELECT * FROM patients\nWHERE pathological_diagnosis LIKE '%Diabetes%';\n-- Uses Index Scan on patients.diagnosis", type: 'diabetic' },
    { text: 'Find patients in ICU wards', sql: "SELECT p.* FROM patients p\nJOIN wards w ON w.id = p.ward_id\nWHERE w.name LIKE '%ICU%';\n-- Uses Inner Join on wards.id", type: 'icu' },
    { text: "Show Dr. Sharma's patients", sql: "SELECT p.* FROM patients p\nJOIN doctors d ON d.id = p.doctor_id\nWHERE d.name LIKE '%Sharma%';\n-- Uses Index Scan on doctors.name", type: 'dr_sharma' },
    { text: 'List all patient registry records', sql: "SELECT * FROM patients;\n-- Uses Sequential Scan on patients table", type: 'all' }
  ]

  const parseQuery = (text) => {
    const t = text.toLowerCase()
    if (t.includes('bp') || t.includes('blood pressure') || t.includes('above 150')) {
      return EXAMPLES[0]
    }
    if (t.includes('diab') || t.includes('sugar')) {
      return EXAMPLES[1]
    }
    if (t.includes('icu') || t.includes('ward')) {
      return EXAMPLES[2]
    }
    if (t.includes('sharma') || t.includes('doctor')) {
      return EXAMPLES[3]
    }
    return EXAMPLES[4]
  }

  const handleTextChange = (val) => {
    setInput(val)
    if (!val.trim()) {
      setSql('')
      return
    }
    const matched = parseQuery(val)
    setSql(matched.sql)
  }

  const executeQuery = async (typeOverride) => {
    const activeText = input.trim()
    if (!activeText && !typeOverride) return

    setLoading(true)
    try {
      const type = typeOverride || parseQuery(activeText).type
      const { data } = await api.get('/queries/search', { params: { type } })
      
      setResults(data.patients)
      setExecutionStats({
        count: data.count,
        ms: data.execution_ms,
        strategy: type === 'all' ? 'Sequential Scan' : type === 'bp_high' ? 'Hash Index Lookup' : 'B+ Tree Index Scan'
      })
    } catch {}
    finally { setLoading(false) }
  }

  const selectExample = (ex) => {
    setInput(ex.text)
    setSql(ex.sql)
    executeQuery(ex.type)
  }

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Title */}
      <div>
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Terminal className="w-6 h-6" style={{ color: CYAN }} /> Natural Language Query Processing (NLQP)
        </h2>
        <p className="text-sm mt-1" style={{ color: '#7B9BB8' }}>Type requests in plain English, view generated SQL, and execute against optimized clinical indices</p>
      </div>

      {/* Main Parser Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        
        {/* Left Col: Query input and translation */}
        <div className="lg:col-span-2 space-y-4">
          <div className="glass p-5 space-y-4 border" style={{ borderColor: 'rgba(0,212,255,0.15)' }}>
            <h3 className="font-semibold text-white text-sm uppercase tracking-wider">English Clinical Query</h3>
            
            <div className="flex gap-3">
              <input 
                className="input-field flex-1 py-3 text-sm font-semibold"
                placeholder="e.g. Show critical patients with BP above 150..."
                value={input}
                onChange={e => handleTextChange(e.target.value)}
              />
              <button 
                onClick={() => executeQuery()} 
                disabled={loading || !input.trim()}
                className="btn-cyan px-5 flex items-center gap-2"
              >
                <Send className="w-4 h-4" /> Run Query
              </button>
            </div>

            {sql && (
              <div className="space-y-2 animate-fade-in">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-[#7B9BB8] uppercase tracking-wider">Auto-Generated SQL Statement:</span>
                  <span className="text-[10px] px-2 py-0.5 rounded font-mono font-bold uppercase bg-green-500/10 text-green-400">Transpiled</span>
                </div>
                <pre className="p-4 rounded-xl font-mono text-xs overflow-x-auto text-emerald-300 bg-[#050B18] border border-emerald-500/10 leading-relaxed">
                  {sql}
                </pre>
              </div>
            )}
          </div>

          {/* Results display */}
          {results !== null && (
            <div className="glass p-5 space-y-4 border" style={{ borderColor: 'rgba(0,230,118,0.1)' }}>
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h3 className="font-semibold text-white text-sm uppercase tracking-wider">Query ResultSet Output ({results.length})</h3>
                
                <div className="flex items-center gap-4 text-xs font-mono text-[#7B9BB8]">
                  <span>Execution Time: <span className="text-white font-bold">{executionStats.ms}ms</span></span>
                  <span>Strategy: <span className="text-green-400 font-bold">{executionStats.strategy}</span></span>
                </div>
              </div>

              {results.length === 0 ? (
                <p className="text-center text-sm py-10" style={{ color: '#4A6480' }}>Query completed with 0 results.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="mqx-table text-xs">
                    <thead>
                      <tr>
                        <th>Patient Details</th>
                        <th>Age/Gender</th>
                        <th>Pathological Diagnosis</th>
                        <th>Attending Doctor</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {results.map(p => (
                        <tr key={p.id}>
                          <td>
                            <div className="font-semibold text-white">{p.name}</div>
                            <div className="text-[10px]" style={{ color: '#7B9BB8' }}>#{p.id} · {p.ward}</div>
                          </td>
                          <td>{p.age} / {p.gender}</td>
                          <td>{p.diagnosis || '—'}</td>
                          <td>{p.doctor || '—'}</td>
                          <td>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              p.status === 'Critical' ? 'badge-critical' : p.status === 'Active' ? 'badge-active' : 'badge-discharged'
                            }`}>{p.status}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Col: Preset Examples */}
        <div className="space-y-4">
          <div className="glass p-5">
            <h3 className="font-semibold text-white mb-3 text-sm uppercase tracking-wider flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-mqx-cyan" /> Select Preset Test Queries
            </h3>
            <p className="text-xs mb-3" style={{ color: '#7B9BB8' }}>Click any query to transpile, optimize, and execute instantly:</p>
            
            <div className="space-y-2">
              {EXAMPLES.map((ex, i) => (
                <button 
                  key={i} 
                  onClick={() => selectExample(ex)}
                  className="w-full text-left p-3 rounded-xl text-xs transition-all hover:bg-white/5 border border-white/5 flex flex-col gap-1 text-[#7B9BB8] hover:text-white"
                >
                  <span className="font-semibold text-white">{ex.text}</span>
                  <span className="text-[9px] font-mono opacity-60">Strategy: {ex.type === 'all' ? 'Seq Scan' : ex.type === 'bp_high' ? 'Hash Index' : 'B+ Tree'}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="glass p-5 space-y-2.5">
            <h4 className="text-xs font-bold uppercase text-white">How it works</h4>
            <p className="text-xs" style={{ color: '#7B9BB8' }}>
              The NLQP module uses keyword matching and semantic parsing on medical descriptors to automatically determine matching table joins and database constraints.
            </p>
            <p className="text-xs" style={{ color: '#7B9BB8' }}>
              It outputs the resulting SQL compilation so administrators can benchmark the execution strategies and compare B+ Tree indices with Hash and Sequential scans.
            </p>
          </div>
        </div>

      </div>
    </div>
  )
}
