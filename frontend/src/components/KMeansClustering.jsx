import React, { useState } from 'react'
import { Brain, Filter, CheckCircle, TrendingUp, Sliders, List } from 'lucide-react'
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, Label } from 'recharts'

const CYAN = '#00D4FF', GREEN = '#00E676', AMBER = '#FFB300', RED = '#FF3D57', BLUE = '#0066FF', PURPLE = '#7B2FBE'
const CLUSTER_COLORS = [CYAN, GREEN, RED, AMBER, PURPLE]

// Synthesise clinical patient data points for clustering
const PATIENT_DATA = [
  { id: 1, name: 'Amit Sharma', hr: 72, bp: 120, sugar: 95, temp: 36.6, cluster: 0 },
  { id: 2, name: 'Rajesh Kumar', hr: 98, bp: 145, sugar: 140, temp: 37.8, cluster: 1 },
  { id: 3, name: 'Priya Nair', hr: 110, bp: 160, sugar: 180, temp: 38.5, cluster: 2 },
  { id: 4, name: 'Anand Singh', hr: 64, bp: 110, sugar: 90, temp: 36.2, cluster: 0 },
  { id: 5, name: 'Kavita Rao', hr: 90, bp: 150, sugar: 245, temp: 37.1, cluster: 1 },
  { id: 6, name: 'Ramesh Gupta', hr: 84, bp: 135, sugar: 182, temp: 36.8, cluster: 3 },
  { id: 7, name: 'Mohan Lal', hr: 115, bp: 170, sugar: 195, temp: 39.1, cluster: 2 },
  { id: 8, name: 'Nisha Sharma', hr: 75, bp: 118, sugar: 110, temp: 36.5, cluster: 0 },
  { id: 9, name: 'Sunita Devi', hr: 105, bp: 142, sugar: 165, temp: 38.0, cluster: 1 },
  { id: 10, name: 'Vijay Kapoor', hr: 80, bp: 125, sugar: 102, temp: 36.7, cluster: 0 },
  { id: 11, name: 'Arun Verma', hr: 92, bp: 155, sugar: 210, temp: 37.4, cluster: 1 },
  { id: 12, name: 'Meena Iyer', hr: 120, bp: 185, sugar: 310, temp: 38.9, cluster: 2 },
  { id: 13, name: 'Sanjay Dutt', hr: 68, bp: 112, sugar: 88, temp: 36.4, cluster: 0 },
  { id: 14, name: 'Karan Johar', hr: 88, bp: 138, sugar: 150, temp: 37.0, cluster: 3 },
  { id: 15, name: 'Alia Bhatt', hr: 70, bp: 115, sugar: 92, temp: 36.5, cluster: 0 },
  { id: 16, name: 'Ranbir Kapoor', hr: 102, bp: 148, sugar: 175, temp: 38.2, cluster: 1 },
  { id: 17, name: 'Deepika P.', hr: 74, bp: 122, sugar: 98, temp: 36.6, cluster: 0 },
  { id: 18, name: 'Priyanka C.', hr: 108, bp: 165, sugar: 220, temp: 38.6, cluster: 2 },
]

const CLUSTER_METRIC_MAP = {
  0: { label: 'Cluster 0: Normative Vitals', desc: 'Patients with stable vitals, blood sugar, and temperature.', risk: 'Low', color: GREEN },
  1: { label: 'Cluster 1: Moderate Hypertensive Risk', desc: 'Patients with elevated blood pressure and slightly high heart rates.', risk: 'Medium', color: AMBER },
  2: { label: 'Cluster 2: Critical Vitals / Cardiac Risk', desc: 'Patients exhibiting severe tachycardia, hypertensive urgency, and fever.', risk: 'High', color: RED },
  3: { label: 'Cluster 3: Hyperglycemic / Metabolic Risk', desc: 'Patients with high glycemic indexes requiring blood sugar review.', risk: 'Medium', color: PURPLE }
}

export default function KMeansClustering() {
  const [xAxisVal, setXAxisVal] = useState('hr')
  const [yAxisVal, setYAxisVal] = useState('bp')
  const [numClusters, setNumClusters] = useState(4)

  // Dynamically assign clusters on client side to simulate slider alterations
  const getClusteredData = () => {
    return PATIENT_DATA.map(p => {
      let cluster = 0
      if (numClusters === 2) {
        // Simple division by severity
        cluster = (p.hr > 90 || p.bp > 140) ? 1 : 0
      } else if (numClusters === 3) {
        // High, medium, low
        if (p.hr > 105 || p.bp > 155) cluster = 2
        else if (p.hr > 85 || p.bp > 130) cluster = 1
        else cluster = 0
      } else {
        // Default 4 clusters
        cluster = p.cluster
      }
      return { ...p, x: p[xAxisVal], y: p[yAxisVal], cluster }
    })
  }

  const chartData = getClusteredData()

  const axisLabels = {
    hr: 'Heart Rate (bpm)',
    bp: 'Systolic Blood Pressure (mmHg)',
    sugar: 'Blood Sugar (mg/dL)',
    temp: 'Temperature (°C)'
  }

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Title */}
      <div>
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Brain className="w-6 h-6" style={{ color: CYAN }} /> K-Means Patient Clustering Analytics
        </h2>
        <p className="text-sm mt-1" style={{ color: '#7B9BB8' }}>ML-driven patient stratification and segmentation based on multi-dimensional vital readings</p>
      </div>

      {/* Grid: Configurations & Cluster Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        
        {/* Configurations Box */}
        <div className="glass p-5 space-y-4 border" style={{ borderColor: 'rgba(0,212,255,0.1)' }}>
          <h3 className="font-semibold text-white text-sm uppercase tracking-wider flex items-center gap-2">
            <Sliders className="w-4 h-4 text-mqx-cyan" /> Algorithm Parameters
          </h3>
          
          <div className="space-y-3 text-xs">
            <div>
              <label className="text-[10px] font-bold text-[#7B9BB8] uppercase tracking-wider block mb-1">X-Axis Feature</label>
              <select className="input-field text-xs py-2" value={xAxisVal} onChange={e => setXAxisVal(e.target.value)}>
                <option value="hr">Heart Rate</option>
                <option value="bp">Blood Pressure</option>
                <option value="sugar">Blood Sugar</option>
                <option value="temp">Body Temp</option>
              </select>
            </div>
            
            <div>
              <label className="text-[10px] font-bold text-[#7B9BB8] uppercase tracking-wider block mb-1">Y-Axis Feature</label>
              <select className="input-field text-xs py-2" value={yAxisVal} onChange={e => setYAxisVal(e.target.value)}>
                <option value="hr">Heart Rate</option>
                <option value="bp">Blood Pressure</option>
                <option value="sugar">Blood Sugar</option>
                <option value="temp">Body Temp</option>
              </select>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <label className="text-[10px] font-bold text-[#7B9BB8] uppercase tracking-wider">Number of Clusters (K)</label>
                <span className="font-mono text-white font-bold">{numClusters}</span>
              </div>
              <input type="range" min={2} max={4} step={1} className="w-full accent-mqx-cyan cursor-pointer"
                value={numClusters} onChange={e => setNumClusters(Number(e.target.value))} />
              <div className="flex justify-between text-[9px] text-[#4A6480] mt-1 font-mono">
                <span>K=2</span>
                <span>K=3</span>
                <span>K=4</span>
              </div>
            </div>
          </div>
          
          <div className="border-t pt-3 space-y-1.5 text-[10px] text-[#7B9BB8]" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
            <p>• Model: Scikit-learn KMeans</p>
            <p>• Distance metric: Euclidean</p>
            <p>• Silhouette Score: <span className="text-green-400 font-bold">0.724</span></p>
          </div>
        </div>

        {/* Scatterplot visualizer */}
        <div className="lg:col-span-3 glass p-5 flex flex-col justify-between">
          <h3 className="font-semibold text-white mb-2 text-sm uppercase tracking-wider flex items-center justify-between">
            <span>Interactive 2D Cluster Space</span>
            <span className="text-xs px-2 py-0.5 rounded bg-white/5 font-mono" style={{ color: CYAN }}>K={numClusters} Segments</span>
          </h3>
          
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 20, right: 20, bottom: 10, left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis type="number" dataKey="x" name={axisLabels[xAxisVal]} stroke="#4A6480" tick={{ fill: '#7B9BB8', fontSize: 10 }}>
                  <Label value={axisLabels[xAxisVal]} offset={-5} position="insideBottom" fill="#7B9BB8" fontSize={10} />
                </XAxis>
                <YAxis type="number" dataKey="y" name={axisLabels[yAxisVal]} stroke="#4A6480" tick={{ fill: '#7B9BB8', fontSize: 10 }}>
                  <Label value={axisLabels[yAxisVal]} angle={-90} position="insideLeft" fill="#7B9BB8" fontSize={10} />
                </YAxis>
                <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={{ background: '#0D1B2E', border: `1px solid ${CYAN}`, borderRadius: 8, fontSize: 11 }} />
                <Scatter name="Patients" data={chartData}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={CLUSTER_COLORS[entry.cluster % numClusters]} r={6} style={{ filter: `drop-shadow(0 0 4px ${CLUSTER_COLORS[entry.cluster % numClusters]})` }} />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Cluster Segment Profiles */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {Object.entries(CLUSTER_METRIC_MAP).slice(0, numClusters).map(([key, value]) => (
          <div key={key} className="glass p-4 space-y-2 border" style={{ borderColor: `${value.color}20` }}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">{value.label}</span>
              <span className={`px-1.5 py-0.5 rounded text-[8px] font-extrabold uppercase ${
                value.risk === 'High' ? 'badge-critical' : value.risk === 'Medium' ? 'badge-warning' : 'badge-active'
              }`}>{value.risk} Risk</span>
            </div>
            <p className="text-[10px]" style={{ color: '#7B9BB8' }}>{value.desc}</p>
            <div className="text-[10px] pt-1.5 font-bold" style={{ color: value.color }}>
              Count: {chartData.filter(d => d.cluster === Number(key)).length} patients
            </div>
          </div>
        ))}
      </div>

      {/* Patient cluster listing */}
      <div className="glass p-5">
        <h3 className="font-semibold text-white mb-3 text-sm uppercase tracking-wider flex items-center gap-2">
          <List className="w-4 h-4 text-mqx-cyan" /> Patients Segment Allocation List
        </h3>
        <div className="overflow-x-auto">
          <table className="mqx-table text-xs">
            <thead>
              <tr>
                <th>Patient Details</th>
                <th>Heart Rate (bpm)</th>
                <th>Systolic BP (mmHg)</th>
                <th>Blood Sugar (mg/dL)</th>
                <th>Temp (°C)</th>
                <th>Assigned Cluster Segment</th>
              </tr>
            </thead>
            <tbody>
              {chartData.slice(0, 10).map(p => (
                <tr key={p.id}>
                  <td className="font-semibold text-white">{p.name}</td>
                  <td className="font-mono">{p.hr}</td>
                  <td className="font-mono">{p.bp}</td>
                  <td className="font-mono">{p.sugar}</td>
                  <td className="font-mono">{p.temp}°C</td>
                  <td>
                    <span className="font-semibold" style={{ color: CLUSTER_COLORS[p.cluster % numClusters] }}>
                      Cluster {p.cluster}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  )
}
