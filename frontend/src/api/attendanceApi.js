import api from './axiosInstance'

export const getBatchAttendance = (params) => api.get('/attendance/manage/', { params })
export const saveBatchAttendance = (payload) => api.post('/attendance/manage/', payload)
