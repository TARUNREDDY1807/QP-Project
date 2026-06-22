/**
 * components/patients/PatientList.jsx
 * Filterable, sortable, paginated patient table with quick actions.
 */
import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search, Filter, ChevronUp, ChevronDown, ChevronsUpDown,
  Eye, Edit, Activity, UserCheck, Trash2, Plus, RefreshCw,
  Heart, Users, AlertTriangle, CheckCircle
} from 'lucide-react'
import usePatientStore from '../../store/patientStore'
import { format } from 'date-fns'
import clsx from 'clsx'

// --------------------------------------------------------------------------
// Status pill component
// --------------------------------------------------------------------------
const StatusPill = ({ status }) => {
  const map = {
    stable:     { cls: 'pill-stable',     dot: 'bg-emerald-400', label: 'Stable' },
    warning:    { cls: 'pill-warning',    dot: 'bg-amber-400',   label: 'Warning' },
    critical:   { cls: 'pill-critical',   dot: 'bg-red-400',     label: 'Critical' },
    discharged: { cls: 'pill-discharged', dot: 'bg-slate-400',   label: 'Discharged' },
  }
  const { cls, dot, label } = map[status] || map.stable
  return (
    <span className={cls}>
      <span className={clsx('w-1.5 h-1.5 rounded-full', dot, status === 'critical' && 'animate-pulse')} />
      {label}
    </span>
  )
}

// --------------------------------------------------------------------------
// Sort icon
// --------------------------------------------------------------------------
const SortIcon = ({ field, sortField, sortDir }) => {
  if (sortField !== field) return <ChevronsUpDown className="w-3.5 h-3.5 text-slate-600" />
  return sortDir === 'asc'
    ? <ChevronUp className="w-3.5 h-3.5 text-nexus-100" />
    : <ChevronDown className="w-3.5 h-3.5 text-nexus-100" />
}

// --------------------------------------------------------------------------
// Stats header cards
// --------------------------------------------------------------------------
const StatsBar = ({ stats }) => {
  if (!stats) return null
  const cards = [
    { label: 'Total Active', value: stats.total_active, icon: Users, color: 'text-nexus-100' },
    { label: 'Critical', value: stats.critical, icon: AlertTriangle, color: 'text-red-400' },
    { label: 'Warning', value: stats.warning, icon: Heart, color: 'text-amber-400' },
    { label: 'Stable', value: stats.stable, icon: CheckCircle, color: 'text-emerald-400' },
  ]
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
      {cards.map(({ label, value, icon: Icon, color }) => (
        <div key={label} className="card-sm p-4 flex items-center gap-3">
          <div className={clsx('p-2 rounded-xl bg-nexus-700/50', color)}>
            <Icon className="w-4 h-4" />
          </div>
          <div>
            <p className="text-2xl font-bold text-white leading-none">{value}</p>
            <p className="text-xs text-slate-500 mt-0.5">{label}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

// --------------------------------------------------------------------------
// Main component
// --------------------------------------------------------------------------
export default function PatientList() {
  const navigate = useNavigate()
  const {
    patients, stats, isLoading, error,
    searchQuery, filterWard, filterStatus, sortField, sortDir,
    setSearch, setFilterWard, setFilterStatus, setSort, setPage,
    page, pageSize,
    loadPatients, loadStats, removePatient, openPatientForm, openAddVitals,
    getPaginatedPatients, getFilteredPatients,
  } = usePatientStore()

  const [deleteConfirm, setDeleteConfirm] = useState(null)

  useEffect(() => {
    loadPatients()
    loadStats()
  }, [])

  const { data: pageData, total, totalPages } = getPaginatedPatients()

  // Sort the visible page
  const sorted = [...pageData].sort((a, b) => {
    let av = a[sortField] ?? ''
    let bv = b[sortField] ?? ''
    if (typeof av === 'string') av = av.toLowerCase()
    if (typeof bv === 'string') bv = bv.toLowerCase()
    if (av < bv) return sortDir === 'asc' ? -1 : 1
    if (av > bv) return sortDir === 'asc' ? 1 : -1
    return 0
  })

  const wards = [...new Set(patients.map((p) => p.ward))].sort()

  const handleDelete = async (id) => {
    await removePatient(id)
    setDeleteConfirm(null)
  }

  const columns = [
    { key: 'patient_code', label: 'Code', sortable: true },
    { key: 'name',         label: 'Patient',  sortable: true },
    { key: 'ward',         label: 'Ward',     sortable: true },
    { key: 'bed_number',   label: 'Bed',      sortable: true },
    { key: 'condition_status', label: 'Status', sortable: true },
    { key: 'diagnosis',    label: 'Diagnosis', sortable: false },
    { key: 'doctor_name',  label: 'Physician', sortable: true },
    { key: 'admission_date', label: 'Admitted', sortable: true },
    { key: 'actions',      label: 'Actions',  sortable: false },
  ]

  return (
    <div className="min-h-screen p-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gradient">Patient Registry</h1>
          <p className="text-slate-500 text-sm mt-1">
            {total} patient{total !== 1 ? 's' : ''} found
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            id="refresh-patients-btn"
            onClick={() => { loadPatients(); loadStats() }}
            className="btn-icon bg-nexus-700/40 hover:bg-nexus-600/40 text-slate-400 hover:text-slate-200 border border-nexus-600/30"
            title="Refresh"
          >
            <RefreshCw className={clsx('w-4 h-4', isLoading && 'animate-spin')} />
          </button>
          <button
            id="add-patient-btn"
            onClick={() => openPatientForm()}
            className="btn-primary"
          >
            <Plus className="w-4 h-4" />
            Add Patient
          </button>
        </div>
      </div>

      {/* Stats bar */}
      <StatsBar stats={stats} />

      {/* Filters */}
      <div className="card p-4 mb-4">
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              id="patient-search"
              type="text"
              placeholder="Search name, ward, bed, code…"
              value={searchQuery}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-9"
            />
          </div>

          {/* Ward filter */}
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <select
              id="filter-ward"
              value={filterWard}
              onChange={(e) => setFilterWard(e.target.value)}
              className="input pl-9 pr-8 appearance-none min-w-[140px]"
            >
              <option value="">All Wards</option>
              {wards.map((w) => <option key={w} value={w}>{w}</option>)}
            </select>
          </div>

          {/* Status filter */}
          <select
            id="filter-status"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="input appearance-none min-w-[140px]"
          >
            <option value="">All Statuses</option>
            <option value="stable">Stable</option>
            <option value="warning">Warning</option>
            <option value="critical">Critical</option>
            <option value="discharged">Discharged</option>
          </select>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-nexus-800/80 border-b border-nexus-700/40">
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={clsx(
                      'table-header',
                      col.sortable && 'cursor-pointer hover:text-slate-300 select-none'
                    )}
                    onClick={() => col.sortable && setSort(col.key)}
                  >
                    <span className="inline-flex items-center gap-1">
                      {col.label}
                      {col.sortable && (
                        <SortIcon field={col.key} sortField={sortField} sortDir={sortDir} />
                      )}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b border-nexus-700/30">
                    {columns.map((col) => (
                      <td key={col.key} className="table-cell">
                        <div className="h-4 bg-nexus-700/40 rounded animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : sorted.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="table-cell text-center text-slate-500 py-12">
                    No patients found matching your filters.
                  </td>
                </tr>
              ) : (
                sorted.map((patient) => (
                  <tr
                    key={patient.id}
                    id={`patient-row-${patient.id}`}
                    className="table-row"
                    onClick={() => navigate(`/patients/${patient.id}`)}
                  >
                    <td className="table-cell">
                      <span className="font-mono text-nexus-100 text-xs bg-nexus-700/50 px-2 py-0.5 rounded">
                        {patient.patient_code}
                      </span>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-nexus-600/50 flex items-center justify-center text-xs font-bold text-nexus-100 flex-shrink-0">
                          {patient.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-medium text-slate-200 text-sm">{patient.name}</p>
                          <p className="text-xs text-slate-500">
                            {patient.age}y • {patient.gender}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell">
                      <span className="text-nexus-100 font-medium">{patient.ward}</span>
                    </td>
                    <td className="table-cell">
                      <span className="font-mono text-sm">{patient.bed_number}</span>
                    </td>
                    <td className="table-cell">
                      <StatusPill status={patient.condition_status} />
                    </td>
                    <td className="table-cell max-w-[200px]">
                      <p className="truncate text-slate-400 text-xs" title={patient.diagnosis}>
                        {patient.diagnosis}
                      </p>
                    </td>
                    <td className="table-cell text-slate-400 text-xs">
                      {patient.doctor_name}
                    </td>
                    <td className="table-cell text-xs text-slate-500">
                      {patient.admission_date
                        ? format(new Date(patient.admission_date), 'dd MMM yyyy')
                        : '—'}
                    </td>
                    <td className="table-cell" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-1">
                        <button
                          id={`view-patient-${patient.id}`}
                          className="btn-icon bg-nexus-700/40 hover:bg-nexus-600/60 text-slate-400 hover:text-nexus-100"
                          onClick={() => navigate(`/patients/${patient.id}`)}
                          title="View"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          id={`edit-patient-${patient.id}`}
                          className="btn-icon bg-nexus-700/40 hover:bg-nexus-600/60 text-slate-400 hover:text-amber-400"
                          onClick={() => openPatientForm(patient)}
                          title="Edit"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          id={`vitals-patient-${patient.id}`}
                          className="btn-icon bg-nexus-700/40 hover:bg-emerald-500/20 text-slate-400 hover:text-emerald-400"
                          onClick={() => { navigate(`/patients/${patient.id}`); openAddVitals() }}
                          title="Add Vitals"
                        >
                          <Activity className="w-3.5 h-3.5" />
                        </button>
                        {deleteConfirm === patient.id ? (
                          <button
                            id={`confirm-delete-${patient.id}`}
                            className="btn-icon bg-red-500/20 text-red-400 animate-bounce-in"
                            onClick={() => handleDelete(patient.id)}
                            title="Confirm delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <button
                            id={`delete-patient-${patient.id}`}
                            className="btn-icon bg-nexus-700/40 hover:bg-red-500/20 text-slate-400 hover:text-red-400"
                            onClick={() => setDeleteConfirm(patient.id)}
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-nexus-700/40">
            <p className="text-xs text-slate-500">
              Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}
            </p>
            <div className="flex items-center gap-1">
              <button
                id="prev-page-btn"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
                className="btn-secondary text-xs px-3 py-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                ← Prev
              </button>
              {Array.from({ length: Math.min(totalPages, 5) }).map((_, i) => {
                const p = i + 1
                return (
                  <button
                    key={p}
                    id={`page-btn-${p}`}
                    onClick={() => setPage(p)}
                    className={clsx(
                      'w-8 h-8 rounded-lg text-xs font-medium transition-colors',
                      page === p
                        ? 'bg-nexus-300 text-white'
                        : 'text-slate-400 hover:bg-nexus-700/60'
                    )}
                  >
                    {p}
                  </button>
                )
              })}
              <button
                id="next-page-btn"
                disabled={page === totalPages}
                onClick={() => setPage(page + 1)}
                className="btn-secondary text-xs px-3 py-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
