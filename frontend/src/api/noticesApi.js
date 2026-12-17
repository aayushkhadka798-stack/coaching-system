import api from './axiosInstance'

export const listManagedNotices = (params) => api.get('/notices/manage/', { params })
export const createNotice = (payload) => api.post('/notices/manage/', payload)
export const updateNotice = (id, payload) => api.patch(`/notices/manage/${id}/`, payload)
export const deleteNotice = (id) => api.delete(`/notices/manage/${id}/`)
export const listTeacherNotices = () => api.get('/notices/teacher/')
export const markTeacherNoticeRead = (id) => api.post(`/notices/teacher/${id}/read/`)
