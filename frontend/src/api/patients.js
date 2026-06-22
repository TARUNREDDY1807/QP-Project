/**
 * api/patients.js
 * Axios-based API client for the Patient Management module.
 */
import axios from 'axios'

const api = axios.create({
  baseURL: '/api/v1',
  headers: {
    'Content-Type': 'application/json',
    // In production: inject JWT from auth store
    // Authorization: `Bearer ${getToken()}`
    Authorization: 'Bearer admin-token',
  },
})

// Request interceptor – can be replaced with real auth later
api.interceptors.request.use((config) => config)

// Response interceptor for uniform error handling
api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const message =
      err.response?.data?.detail || err.message || 'Network error'
    return Promise.reject(new Error(message))
  }
)

// --------------------------------------------------------------------------
// Patients
// --------------------------------------------------------------------------
export const fetchPatients = (params = {}) =>
  api.get('/patients/', { params })

export const fetchPatient = (id) =>
  api.get(`/patients/${id}`)

export const createPatient = (data) =>
  api.post('/patients/', data)

export const updatePatient = (id, data) =>
  api.patch(`/patients/${id}`, data)

export const deletePatient = (id) =>
  api.delete(`/patients/${id}`)

export const fetchPatientsByWard = (wardName) =>
  api.get(`/patients/ward/${wardName}`)

export const fetchStats = () =>
  api.get('/patients/stats/summary')

export const assignNurse = (patientId, nurseId) =>
  api.patch(`/patients/${patientId}/assign`, { nurse_id: nurseId })

// --------------------------------------------------------------------------
// Vitals
// --------------------------------------------------------------------------
export const fetchVitals = (patientId, limit = 50) =>
  api.get(`/patients/${patientId}/vitals`, { params: { limit } })

export const addVital = (patientId, data) =>
  api.post(`/patients/${patientId}/vitals`, data)

// --------------------------------------------------------------------------
// Beds
// --------------------------------------------------------------------------
export const fetchBeds = (wardName) =>
  api.get(`/patients/beds/${wardName}`)
