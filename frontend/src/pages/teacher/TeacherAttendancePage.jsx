import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { CheckCircle2, ClipboardCheck } from 'lucide-react'
import TeacherPageShell from '../../components/teacher/TeacherPageShell'
import { Button, Card } from '../../components/ui'
import EmptyState from '../../components/shared/EmptyState'
import { listBatches } from '../../api/academicsApi'
import { getBatchAttendance, saveBatchAttendance } from '../../api/attendanceApi'

const todayISO = () => new Date().toISOString().slice(0, 10)

export default function TeacherAttendancePage() {
  const [searchParams] = useSearchParams()
  const [batches, setBatches] = useState([])
  const [selectedBatch, setSelectedBatch] = useState(searchParams.get('batch') || '')
  const [date, setDate] = useState(todayISO)
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    listBatches({ page_size: 100 })
      .then(({ data }) => {
        const list = data.results || data
        setBatches(list)
        if (!selectedBatch && list.length) setSelectedBatch(String(list[0].id))
      })
      .catch(() => toast.error('Unable to load your batches.'))
  }, [])

  useEffect(() => {
    if (!selectedBatch || !date) return
    setLoading(true)
    getBatchAttendance({ batch: selectedBatch, date })
      .then(({ data }) => setStudents(data.students || []))
      .catch(() => toast.error('Unable to load batch attendance.'))
      .finally(() => setLoading(false))
  }, [selectedBatch, date])

  const setStatus = (enrollmentId, status) => {
    setStudents((prev) => prev.map((row) => (row.enrollment_id === enrollmentId ? { ...row, status } : row)))
  }

  const markAllPresent = () => {
    setStudents((prev) => prev.map((row) => ({ ...row, status: 'present' })))
  }

  const counts = useMemo(() => ({
    present: students.filter((s) => s.status === 'present').length,
    late: students.filter((s) => s.status === 'late').length,
    absent: students.filter((s) => s.status === 'absent').length,
    unmarked: students.filter((s) => !s.status).length,
  }), [students])

  const handleSave = () => {
    const marked = students.filter((s) => s.status)
    if (!marked.length) return toast.error('Select an attendance status for at least one student.')
    setSaving(true)
    saveBatchAttendance({
      batch: Number(selectedBatch),
      date,
      records: marked.map((s) => ({ enrollment_id: s.enrollment_id, status: s.status })),
    })
      .then(({ data }) => {
        setStudents(data.students || [])
        toast.success('Attendance saved successfully.')
      })
      .catch((error) => toast.error(error.response?.data?.detail || 'Unable to save attendance.'))
      .finally(() => setSaving(false))
  }

  return (
    <TeacherPageShell activePath="attendance" title="Attendance">
      <header className="profile-header">
        <div>
          <p className="eyebrow">TEACHER PORTAL</p>
          <h1>Mark attendance</h1>
          <p className="muted">Choose a batch and date to record or update daily attendance.</p>
        </div>
        {students.length > 0 && (
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Button variant="outline" onClick={markAllPresent}><CheckCircle2 size={16} />Mark all present</Button>
            <Button onClick={handleSave} disabled={saving}><ClipboardCheck size={16} />{saving ? 'Saving...' : 'Save attendance'}</Button>
          </div>
        )}
      </header>

      <Card className="attendance-controls-card">
        <div className="attendance-filters">
          <label>
            <span>Batch</span>
            <select className="ui-input" value={selectedBatch} onChange={(e) => setSelectedBatch(e.target.value)}>
              {!batches.length && <option value="">No batches assigned</option>}
              {batches.map((b) => <option key={b.id} value={b.id}>{b.name} ({b.course_name})</option>)}
            </select>
          </label>
          <label>
            <span>Date</span>
            <input className="ui-input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <div className="attendance-pills-summary">
            <span className="status-badge active">{counts.present} Present</span>
            <span className="status-badge late-pill">{counts.late} Late</span>
            <span className="status-badge inactive">{counts.absent} Absent</span>
            {counts.unmarked > 0 && <span className="status-badge">{counts.unmarked} Unmarked</span>}
          </div>
        </div>
      </Card>

      {loading ? (
        <Card><div className="skeleton-row" /></Card>
      ) : students.length ? (
        <Card className="attendance-sheet-card">
          <div className="attendance-sheet">
            {students.map((student) => (
              <div className="attendance-row" key={student.enrollment_id}>
                <div className="student-payment">
                  <span className="payment-avatar">{(student.student_name || 'S')[0].toUpperCase()}</span>
                  <div>
                    <strong>{student.student_name}</strong>
                    <small>{student.roll_no ? `Roll ${student.roll_no} · ` : ''}{student.student_email}</small>
                  </div>
                </div>
                <div className="attendance-toggle-group" role="group" aria-label={`Attendance for ${student.student_name}`}>
                  {['present', 'late', 'absent'].map((option) => (
                    <button
                      key={option}
                      type="button"
                      className={`att-pill ${option} ${student.status === option ? 'selected' : ''}`}
                      onClick={() => setStatus(student.enrollment_id, option)}
                    >
                      {option.charAt(0).toUpperCase() + option.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : (
        <EmptyState title="No students to mark" description={batches.length ? 'This batch has no active enrollments yet.' : 'You have no assigned batches yet.'} />
      )}
    </TeacherPageShell>
  )
}
