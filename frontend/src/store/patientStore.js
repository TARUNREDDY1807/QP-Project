/**
 * store/patientStore.js
 * Zustand state management for the Patient Management module.
 */
import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import {
  fetchPatients,
  fetchPatient,
  createPatient,
  updatePatient,
  deletePatient,
  fetchVitals,
  addVital,
  assignNurse,
  fetchStats,
} from '../api/patients'

const usePatientStore = create(
  devtools(
    (set, get) => ({
      // -------------------------------------------------------------------------
      // State
      // -------------------------------------------------------------------------
      patients: [],
      selectedPatient: null,
      vitals: [],
      stats: null,

      isLoading: false,
      isVitalsLoading: false,
      isSaving: false,
      error: null,

      // Pagination & filters
      page: 1,
      pageSize: 10,
      searchQuery: '',
      filterWard: '',
      filterStatus: '',
      sortField: 'name',
      sortDir: 'asc',

      // UI state
      showAddVitalsModal: false,
      showPatientForm: false,
      editingPatient: null,

      // -------------------------------------------------------------------------
      // Computed helpers
      // -------------------------------------------------------------------------
      getFilteredPatients: () => {
        const { patients, searchQuery, filterWard, filterStatus } = get()
        let list = [...patients]

        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase()
          list = list.filter(
            (p) =>
              p.name.toLowerCase().includes(q) ||
              p.ward.toLowerCase().includes(q) ||
              p.bed_number.includes(q) ||
              p.patient_code.toLowerCase().includes(q)
          )
        }
        if (filterWard) {
          list = list.filter((p) => p.ward === filterWard)
        }
        if (filterStatus) {
          list = list.filter((p) => p.condition_status === filterStatus)
        }
        return list
      },

      getPaginatedPatients: () => {
        const { page, pageSize } = get()
        const filtered = get().getFilteredPatients()
        const start = (page - 1) * pageSize
        return {
          data: filtered.slice(start, start + pageSize),
          total: filtered.length,
          totalPages: Math.ceil(filtered.length / pageSize),
        }
      },

      // -------------------------------------------------------------------------
      // Actions
      // -------------------------------------------------------------------------
      loadPatients: async () => {
        set({ isLoading: true, error: null })
        try {
          const data = await fetchPatients({ limit: 500 })
          set({ patients: data, isLoading: false })
        } catch (err) {
          set({ error: err.message, isLoading: false })
        }
      },

      loadPatient: async (id) => {
        set({ isLoading: true, error: null, selectedPatient: null })
        try {
          const data = await fetchPatient(id)
          set({ selectedPatient: data, isLoading: false })
        } catch (err) {
          set({ error: err.message, isLoading: false })
        }
      },

      loadVitals: async (patientId, limit = 50) => {
        set({ isVitalsLoading: true })
        try {
          const data = await fetchVitals(patientId, limit)
          set({ vitals: data, isVitalsLoading: false })
        } catch (err) {
          set({ error: err.message, isVitalsLoading: false })
        }
      },

      loadStats: async () => {
        try {
          const data = await fetchStats()
          set({ stats: data })
        } catch (err) {
          console.error('Stats load failed:', err)
        }
      },

      registerPatient: async (patientData) => {
        set({ isSaving: true, error: null })
        try {
          const newPatient = await createPatient(patientData)
          set((state) => ({
            patients: [newPatient, ...state.patients],
            isSaving: false,
            showPatientForm: false,
          }))
          return newPatient
        } catch (err) {
          set({ error: err.message, isSaving: false })
          throw err
        }
      },

      editPatient: async (id, data) => {
        set({ isSaving: true, error: null })
        try {
          const updated = await updatePatient(id, data)
          set((state) => ({
            patients: state.patients.map((p) => (p.id === id ? updated : p)),
            selectedPatient:
              state.selectedPatient?.id === id ? updated : state.selectedPatient,
            isSaving: false,
            showPatientForm: false,
            editingPatient: null,
          }))
          return updated
        } catch (err) {
          set({ error: err.message, isSaving: false })
          throw err
        }
      },

      removePatient: async (id) => {
        try {
          await deletePatient(id)
          set((state) => ({
            patients: state.patients.filter((p) => p.id !== id),
          }))
        } catch (err) {
          set({ error: err.message })
        }
      },

      submitVital: async (patientId, vitalData) => {
        set({ isSaving: true, error: null })
        try {
          const vital = await addVital(patientId, vitalData)
          set((state) => ({
            vitals: [vital, ...state.vitals],
            isSaving: false,
            showAddVitalsModal: false,
          }))
          return vital
        } catch (err) {
          set({ error: err.message, isSaving: false })
          throw err
        }
      },

      assignNurseToPatient: async (patientId, nurseId) => {
        try {
          const updated = await assignNurse(patientId, nurseId)
          set((state) => ({
            patients: state.patients.map((p) => (p.id === patientId ? updated : p)),
          }))
          return updated
        } catch (err) {
          set({ error: err.message })
          throw err
        }
      },

      // -------------------------------------------------------------------------
      // Filter / sort / pagination setters
      // -------------------------------------------------------------------------
      setSearch: (q) => set({ searchQuery: q, page: 1 }),
      setFilterWard: (w) => set({ filterWard: w, page: 1 }),
      setFilterStatus: (s) => set({ filterStatus: s, page: 1 }),
      setSort: (field) =>
        set((state) => ({
          sortField: field,
          sortDir: state.sortField === field && state.sortDir === 'asc' ? 'desc' : 'asc',
          page: 1,
        })),
      setPage: (p) => set({ page: p }),

      // -------------------------------------------------------------------------
      // UI toggles
      // -------------------------------------------------------------------------
      openAddVitals: () => set({ showAddVitalsModal: true }),
      closeAddVitals: () => set({ showAddVitalsModal: false }),
      openPatientForm: (patient = null) =>
        set({ showPatientForm: true, editingPatient: patient }),
      closePatientForm: () =>
        set({ showPatientForm: false, editingPatient: null }),
      clearError: () => set({ error: null }),
    }),
    { name: 'NexusCare-PatientStore' }
  )
)

export default usePatientStore
