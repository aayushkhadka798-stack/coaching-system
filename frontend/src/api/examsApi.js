import api from './axiosInstance'

export const listExams = (params) => api.get('/exams/manage/', { params })
export const createExam = (payload) => api.post('/exams/manage/', payload)
export const updateExam = (id, payload) => api.patch(`/exams/manage/${id}/`, payload)
export const deleteExam = (id) => api.delete(`/exams/manage/${id}/`)
export const getExamResults = (examId) => api.get(`/exams/manage/${examId}/results/`)
export const saveExamResults = (examId, payload) => api.post(`/exams/manage/${examId}/results/`, payload)
