import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { CalendarDays, Plus, Trash2 } from 'lucide-react'
import {
  listCourses, createCourse, updateCourse, deleteCourse,
  listBatches, createBatch, updateBatch, deleteBatch,
  listSchedules, createSchedule, deleteSchedule,
} from '../../../api/academicsApi'
import { listTeachers } from '../../../api/teacherApi'
import DataTable from '../../../components/shared/DataTable'
import FormDialog from '../../../components/shared/FormDialog'
import ConfirmDialog from '../../../components/shared/ConfirmDialog'
import PageHeader from '../../../components/shared/PageHeader'
import StatusBadge from '../../../components/shared/StatusBadge'
import AdminPageShell from '../../../components/dashboard/AdminPageShell'
import { Button } from '../../../components/ui'

const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export default function ResourceListPage({ type }) {
  const courses = type === 'courses'
  const [data, setData] = useState({ results: [] })
  const [search, setSearch] = useState('')
  const [dialog, setDialog] = useState(false)
  const [selected, setSelected] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [courseOptions, setCourseOptions] = useState([])
  const [teacherOptions, setTeacherOptions] = useState([])
  const [scheduleBatch, setScheduleBatch] = useState(null)
  const [schedules, setSchedules] = useState([])
  const [slotForm, setSlotForm] = useState({ day_of_week: '0', start_time: '09:00', end_time: '10:30', room: '' })

  const load = () => (courses ? listCourses({ search }) : listBatches({ search })).then(({ data: result }) => setData(result))
  useEffect(() => { load().catch(() => toast.error(`Unable to load ${type}.`)) }, [search, type])

  useEffect(() => {
    if (!courses) {
      Promise.all([listCourses({ is_active: true, page_size: 100 }), listTeachers({ is_active: true, page_size: 100 })])
        .then(([courseResponse, teacherResponse]) => {
          const courseData = courseResponse.data.results || courseResponse.data
          const teacherData = teacherResponse.data.results || teacherResponse.data
          setCourseOptions(courseData.map((item) => ({ value: item.id, label: `${item.name} · Rs. ${item.fee_amount}` })))
          setTeacherOptions(teacherData.map((item) => ({ value: item.id, label: `${item.first_name} ${item.last_name}`.trim() || item.email })))
        })
        .catch(() => toast.error('Unable to load course and teacher options.'))
    }
  }, [courses])

  const openSchedules = (batch) => {
    setScheduleBatch(batch)
    listSchedules({ batch: batch.id, page_size: 50 })
      .then(({ data: res }) => setSchedules(res.results || res))
      .catch(() => toast.error('Unable to load batch schedules.'))
  }

  const addSlot = (event) => {
    event.preventDefault()
    createSchedule({ ...slotForm, batch: scheduleBatch.id, day_of_week: Number(slotForm.day_of_week) })
      .then(() => {
        toast.success('Class schedule added.')
        setSlotForm({ day_of_week: '0', start_time: '09:00', end_time: '10:30', room: '' })
        openSchedules(scheduleBatch)
        load()
      })
      .catch((error) => {
        const res = error.response?.data || {}
        const msg = Object.values(res).flat()[0]
        toast.error(res.detail || msg || 'Could not add schedule slot.')
      })
  }

  const removeSlot = (slotId) => {
    deleteSchedule(slotId)
      .then(() => {
        toast.success('Schedule removed.')
        openSchedules(scheduleBatch)
        load()
      })
      .catch(() => toast.error('Unable to remove schedule slot.'))
  }

  const save = (payload) => {
    const request = selected
      ? (courses ? updateCourse(selected.id, payload) : updateBatch(selected.id, payload))
      : (courses ? createCourse(payload) : createBatch(payload))
    request.then(() => { toast.success(`${courses ? 'Course' : 'Batch'} saved.`); setDialog(false); load() }).catch((error) => {
      const response = error.response?.data || {}
      const fieldError = Object.entries(response).find(([, value]) => Array.isArray(value) && value.length)
      toast.error(fieldError ? `${fieldError[0]}: ${fieldError[1][0]}` : response.detail || 'Unable to save.')
    })
  }

  const remove = () => (courses ? deleteCourse(confirm.id) : deleteBatch(confirm.id)).then(() => { toast.success('Deleted.'); setConfirm(null); load() }).catch(() => toast.error('Cannot delete this record.'))

  const fields = courses
    ? [
        { name: 'name', label: 'Name', rules: { required: 'Name is required.' } },
        { name: 'description', label: 'Description' },
        { name: 'fee_amount', label: 'Fee amount (NPR)', type: 'number' },
      ]
    : [
        { name: 'name', label: 'Name', rules: { required: 'Name is required.' } },
        { name: 'course', label: 'Course', type: 'select', options: courseOptions, rules: { required: 'Course is required.' } },
        { name: 'teacher', label: 'Teacher', type: 'select', options: teacherOptions, rules: { required: 'Teacher is required.' } },
        { name: 'start_date', label: 'Start date', type: 'date', rules: { required: 'Start date is required.' } },
        { name: 'end_date', label: 'End date', type: 'date' },
        { name: 'capacity', label: 'Capacity', type: 'number', rules: { min: { value: 1, message: 'Capacity must be at least 1.' } } },
      ]

  const title = courses ? 'Courses' : 'Batches'

  return (
    <AdminPageShell activePath={type} title={title}>
      <PageHeader title={title} description={`Manage ${type} in your center.`} actionLabel={`Add ${courses ? 'course' : 'batch'}`} onAction={() => { setSelected(null); setDialog(true) }} />
      <DataTable
        columns={courses
          ? [
              { key: 'name', label: 'Course', render: (row) => <strong>{row.name}</strong> },
              { key: 'description', label: 'Description', render: (row) => row.description || '—' },
              { key: 'fee_amount', label: 'Fee (NPR)', render: (row) => `Rs. ${Number(row.fee_amount || 0).toLocaleString('en-IN')}` },
              { key: 'is_active', label: 'Status', render: (row) => <StatusBadge active={row.is_active} /> },
            ]
          : [
              { key: 'name', label: 'Batch', render: (row) => <strong>{row.name}</strong> },
              { key: 'course_name', label: 'Course', render: (row) => row.course_name || `Course #${row.course}` },
              { key: 'teacher_name', label: 'Teacher', render: (row) => row.teacher_name || `Teacher #${row.teacher}` },
              { key: 'capacity', label: 'Seats', render: (row) => `${row.enrolled_count ?? 0} / ${row.capacity}` },
              { key: 'schedules', label: 'Timetable', render: (row) => <button type="button" className="text-action" onClick={() => openSchedules(row)} style={{ border: 0, background: 'transparent', cursor: 'pointer', fontWeight: 700, padding: 0 }}>{row.schedules?.length || 0} slots · Manage</button> },
            ]}
        rows={data.results || []}
        search={search}
        onSearch={setSearch}
        onEdit={(row) => { setSelected(row); setDialog(true) }}
        onDelete={setConfirm}
      />
      <FormDialog open={dialog} title={`${selected ? 'Edit' : 'Add'} ${courses ? 'course' : 'batch'}`} initialValues={selected || {}} fields={fields} onSubmit={save} onCancel={() => setDialog(false)} />
      <ConfirmDialog open={Boolean(confirm)} title="Delete record?" description="This action cannot be undone." onCancel={() => setConfirm(null)} onConfirm={remove} />

      {scheduleBatch && (
        <div className="dialog-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setScheduleBatch(null)}>
          <section className="dialog-card form-dialog" style={{ width: 'min(100%, 540px)' }} role="dialog" aria-modal="true" aria-labelledby="sched-title">
            <div className="dialog-icon"><CalendarDays size={20} /></div>
            <h2 id="sched-title">Schedule · {scheduleBatch.name}</h2>
            <p className="muted">Weekly class timetable for {scheduleBatch.course_name}</p>
            <div className="schedule-slot-list">
              {schedules.map((slot) => (
                <div className="schedule-slot-item" key={slot.id}>
                  <div>
                    <strong>{days[slot.day_of_week]} · {slot.start_time} – {slot.end_time}</strong>
                    <small>{slot.room || 'Room TBD'}</small>
                  </div>
                  <button type="button" aria-label="Remove schedule slot" onClick={() => removeSlot(slot.id)}><Trash2 size={15} /></button>
                </div>
              ))}
              {!schedules.length && <p className="muted">No weekly class slots added yet.</p>}
            </div>
            <form className="dialog-form" onSubmit={addSlot} style={{ marginTop: 14 }}>
              <div className="schedule-form-grid">
                <label>
                  <span>Day</span>
                  <select className="ui-input" value={slotForm.day_of_week} onChange={(e) => setSlotForm({ ...slotForm, day_of_week: e.target.value })}>
                    {days.map((d, idx) => <option key={d} value={idx}>{d}</option>)}
                  </select>
                </label>
                <label>
                  <span>Room</span>
                  <input className="ui-input" value={slotForm.room} onChange={(e) => setSlotForm({ ...slotForm, room: e.target.value })} placeholder="Room 101" />
                </label>
                <label>
                  <span>Start</span>
                  <input className="ui-input" type="time" required value={slotForm.start_time} onChange={(e) => setSlotForm({ ...slotForm, start_time: e.target.value })} />
                </label>
                <label>
                  <span>End</span>
                  <input className="ui-input" type="time" required value={slotForm.end_time} onChange={(e) => setSlotForm({ ...slotForm, end_time: e.target.value })} />
                </label>
              </div>
              <div className="dialog-actions">
                <Button type="button" variant="outline" onClick={() => setScheduleBatch(null)}>Done</Button>
                <Button type="submit"><Plus size={15} />Add class slot</Button>
              </div>
            </form>
          </section>
        </div>
      )}
    </AdminPageShell>
  )
}
