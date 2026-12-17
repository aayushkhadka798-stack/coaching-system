import { useEffect, useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { Card } from '../../components/ui'
import StudentPageShell from '../../components/student/StudentPageShell'
import EmptyState from '../../components/shared/EmptyState'
import { listStudentEnrollments } from '../../api/studentApi'

const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function StudentBatchesPage() {
  const [rows, setRows] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    listStudentEnrollments()
      .then(({ data }) => setRows(data.results || data))
      .catch(() => setError('Unable to load your batches.'))
      .finally(() => setLoading(false))
  }, [])

  return (
    <StudentPageShell activePath="batches" title="My batches">
      <header className="profile-header">
        <div>
          <p className="eyebrow">STUDENT PORTAL</p>
          <h1>My batches</h1>
          <p className="muted">Your enrolled courses, teachers, and weekly schedules.</p>
        </div>
      </header>
      {error && <p className="error">{error}</p>}
      {loading ? (
        <Card><div className="skeleton-row" /></Card>
      ) : rows.length ? (
        <div className="portal-card-grid">
          {rows.map((row) => (
            <Card key={row.id} className="batch-detail-card">
              <div className="batch-card-head">
                <span className="ui-badge">{row.status}</span>
                <span className="muted" style={{ fontSize: 12 }}>{row.course}</span>
              </div>
              <h2>{row.batch_name}</h2>
              <p className="muted">Teacher: {row.teacher?.name || 'Assigned soon'}</p>
              <p className="muted" style={{ fontSize: 13 }}>{row.start_date} {row.end_date ? `– ${row.end_date}` : ''}</p>
              <div className="batch-schedule-pills">
                {row.schedules?.length ? row.schedules.map((slot) => (
                  <span key={slot.id} className="schedule-chip">
                    <CalendarDays size={13} /> {days[slot.day_of_week]} {slot.start_time.slice(0, 5)}–{slot.end_time.slice(0, 5)}{slot.room ? ` · ${slot.room}` : ''}
                  </span>
                )) : <small className="muted">Schedule coming soon.</small>}
              </div>
            </Card>
          ))}
        </div>
      ) : !error ? (
        <EmptyState title="No active batch enrollments yet" description="Once your administrator enrolls you in a batch, your class details and schedule will appear here." />
      ) : null}
    </StudentPageShell>
  )
}
