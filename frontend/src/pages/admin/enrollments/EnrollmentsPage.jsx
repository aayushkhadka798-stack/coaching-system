import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { listBatches, listEnrollments, createEnrollment, updateEnrollment } from '../../../api/academicsApi'
import { listStudents } from '../../../api/studentApi'
import DataTable from '../../../components/shared/DataTable'
import FormDialog from '../../../components/shared/FormDialog'
import PageHeader from '../../../components/shared/PageHeader'
import AdminPageShell from '../../../components/dashboard/AdminPageShell'

export default function EnrollmentsPage() {
  const [data, setData] = useState({ results: [] })
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [dialog, setDialog] = useState(false)
  const [selected, setSelected] = useState(null)
  const [studentOptions, setStudentOptions] = useState([])
  const [batchOptions, setBatchOptions] = useState([])

  const load = () => listEnrollments({ search, page }).then(({ data: result }) => setData(result))
  useEffect(() => { load().catch(() => toast.error('Unable to load enrollments.')) }, [search, page])

  useEffect(() => {
    Promise.all([listStudents({ is_active: true, page_size: 100 }), listBatches({ is_active: true, page_size: 100 })])
      .then(([studentRes, batchRes]) => {
        const students = studentRes.data.results || studentRes.data
        const batches = batchRes.data.results || batchRes.data
        setStudentOptions(students.map((s) => ({ value: s.id, label: `${`${s.first_name || ''} ${s.last_name || ''}`.trim() || s.email} (${s.email})` })))
        setBatchOptions(batches.map((b) => ({ value: b.id, label: `${b.name} · ${b.course_name || 'Course'}` })))
      })
      .catch(() => {})
  }, [])

  const save = (payload) => {
    const cleanPayload = {
      ...payload,
      student: Number(payload.student),
      batch: Number(payload.batch),
    }
    return (selected ? updateEnrollment(selected.id, cleanPayload) : createEnrollment(cleanPayload))
      .then(() => {
        toast.success('Enrollment saved.')
        setDialog(false)
        load()
      })
      .catch((error) => {
        const errData = error.response?.data || {}
        const firstErr = Object.values(errData).flat()[0]
        toast.error(errData.detail || firstErr || 'Unable to save enrollment.')
      })
  }

  const fields = [
    { name: 'student', label: 'Student', type: 'select', options: studentOptions, rules: { required: 'Student is required.' } },
    { name: 'batch', label: 'Batch', type: 'select', options: batchOptions, rules: { required: 'Batch is required.' } },
    {
      name: 'status',
      label: 'Status',
      type: 'select',
      options: [
        { value: 'active', label: 'Active' },
        { value: 'completed', label: 'Completed' },
        { value: 'dropped', label: 'Dropped' },
      ],
    },
  ]

  return (
    <AdminPageShell activePath="enrollments" title="Enrollments">
      <PageHeader title="Enrollments" description="Enroll students into center batches and track enrollment status." actionLabel="New enrollment" onAction={() => { setSelected(null); setDialog(true) }} />
      <DataTable
        columns={[
          { key: 'student_name', label: 'Student', render: (row) => <div><strong>{row.student_name || `Student #${row.student}`}</strong><div className="muted" style={{ fontSize: 12 }}>{row.student_email}</div></div> },
          { key: 'batch_name', label: 'Batch', render: (row) => <div><strong>{row.batch_name || `Batch #${row.batch}`}</strong><div className="muted" style={{ fontSize: 12 }}>{row.course_name}</div></div> },
          { key: 'status', label: 'Status', render: (row) => <span className={`status-badge ${row.status === 'active' ? 'active' : 'inactive'}`}>{row.status}</span> },
          { key: 'enrolled_on', label: 'Enrolled on' },
        ]}
        rows={data.results || []}
        search={search}
        onSearch={(val) => { setPage(1); setSearch(val) }}
        onEdit={(row) => { setSelected({ ...row, student: String(row.student), batch: String(row.batch) }); setDialog(true) }}
        pagination={{ page, previous: data.previous, next: data.next, go: setPage }}
      />
      <FormDialog
        open={dialog}
        title={selected ? 'Edit enrollment' : 'New enrollment'}
        initialValues={selected || { status: 'active' }}
        fields={fields}
        onSubmit={save}
        onCancel={() => setDialog(false)}
      />
    </AdminPageShell>
  )
}
