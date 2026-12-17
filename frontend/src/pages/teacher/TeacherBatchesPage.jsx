import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { CalendarDays, UsersRound } from 'lucide-react'
import TeacherPageShell from '../../components/teacher/TeacherPageShell'
import { Button, Card } from '../../components/ui'
import EmptyState from '../../components/shared/EmptyState'
import { listBatches, listEnrollments } from '../../api/academicsApi'

const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function TeacherBatchesPage() {
  const [batches, setBatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [rosterBatch, setRosterBatch] = useState(null)
  const [roster, setRoster] = useState([])
  const [loadingRoster, setLoadingRoster] = useState(false)

  useEffect(() => {
    listBatches({ page_size: 100 })
      .then(({ data }) => setBatches(data.results || data))
      .catch(() => toast.error('Unable to load your assigned batches.'))
      .finally(() => setLoading(false))
  }, [])

  const openRoster = (batch) => {
    setRosterBatch(batch)
    setLoadingRoster(true)
    listEnrollments({ batch: batch.id, status: 'active', page_size: 100 })
      .then(({ data }) => setRoster(data.results || data))
      .catch(() => toast.error('Unable to load student roster.'))
      .finally(() => setLoadingRoster(false))
  }

  return (
    <TeacherPageShell activePath="batches" title="My batches">
      <header className="profile-header">
        <div>
          <p className="eyebrow">TEACHER PORTAL</p>
          <h1>My batches</h1>
          <p className="muted">Assigned classes, weekly schedules, and enrolled student rosters.</p>
        </div>
        <Link className="ui-button" to="/teacher/attendance">Mark attendance</Link>
      </header>

      {loading ? (
        <Card><div className="skeleton-row" /></Card>
      ) : batches.length ? (
        <div className="portal-card-grid">
          {batches.map((batch) => (
            <Card key={batch.id} className="batch-detail-card">
              <div className="batch-card-head">
                <span className="ui-badge">{batch.course_name || 'Course'}</span>
                <span className="muted" style={{ fontSize: 12 }}>{batch.enrolled_count ?? 0} / {batch.capacity} students</span>
              </div>
              <h2>{batch.name}</h2>
              <p className="muted">Starts {batch.start_date}{batch.end_date ? ` · Ends ${batch.end_date}` : ''}</p>
              <div className="batch-schedule-pills">
                {batch.schedules?.length ? batch.schedules.map((slot) => (
                  <span key={slot.id} className="schedule-chip">
                    <CalendarDays size={13} /> {days[slot.day_of_week]} {slot.start_time.slice(0, 5)}–{slot.end_time.slice(0, 5)}{slot.room ? ` · ${slot.room}` : ''}
                  </span>
                )) : <small className="muted">No weekly timetable slots assigned yet.</small>}
              </div>
              <div className="batch-card-actions">
                <Button variant="outline" onClick={() => openRoster(batch)}><UsersRound size={15} /> Roster</Button>
                <Link className="ui-button" to={`/teacher/attendance?batch=${batch.id}`}>Attendance</Link>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState title="No assigned batches yet" description="Once an administrator assigns you to a batch, it will appear here." />
      )}

      {rosterBatch && (
        <div className="dialog-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setRosterBatch(null)}>
          <section className="dialog-card" style={{ width: 'min(100%, 520px)' }} role="dialog" aria-modal="true" aria-labelledby="roster-title">
            <h2 id="roster-title">Student roster · {rosterBatch.name}</h2>
            <p className="muted">{rosterBatch.course_name} · {roster.length} active students</p>
            {loadingRoster ? <div className="skeleton-row" /> : roster.length ? (
              <div className="roster-list">
                {roster.map((enr) => (
                  <div className="roster-row" key={enr.id}>
                    <span className="payment-avatar">{(enr.student_name || enr.student_email || 'S')[0].toUpperCase()}</span>
                    <div>
                      <strong>{enr.student_name || 'Student'}</strong>
                      <small>{enr.student_email}</small>
                    </div>
                    <span className="status-badge active">{enr.status}</span>
                  </div>
                ))}
              </div>
            ) : <p className="muted">No active students enrolled in this batch yet.</p>}
            <div className="dialog-actions">
              <Button onClick={() => setRosterBatch(null)}>Close</Button>
            </div>
          </section>
        </div>
      )}
    </TeacherPageShell>
  )
}
