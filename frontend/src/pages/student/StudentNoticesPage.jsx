import { useEffect, useState } from 'react'
import { Card } from '../../components/ui'
import StudentPageShell from '../../components/student/StudentPageShell'
import EmptyState from '../../components/shared/EmptyState'
import { listStudentNotices, markStudentNoticeRead } from '../../api/studentApi'

export default function StudentNoticesPage() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)

  const load = () => listStudentNotices()
    .then(({ data }) => setRows(data.results || data))
    .catch(() => {})
    .finally(() => setLoading(false))

  useEffect(() => { load() }, [])
  const markRead = (notice) => { if (!notice.is_read) markStudentNoticeRead(notice.id).then(load) }

  return (
    <StudentPageShell activePath="notices" title="Notices">
      <header className="profile-header">
        <div>
          <p className="eyebrow">STUDENT PORTAL</p>
          <h1>Notices</h1>
          <p className="muted">Updates from your center and enrolled batches. Click an unread notice to mark it read.</p>
        </div>
        <span className="ui-badge">{rows.filter((row) => !row.is_read).length} unread</span>
      </header>
      {loading ? (
        <Card><div className="skeleton-row" /></Card>
      ) : rows.length ? (
        <div className="student-notice-list">
          {rows.map((notice) => (
            <Card key={notice.id} className={notice.is_read ? '' : 'notice-unread'} onClick={() => markRead(notice)}>
              <div className="notice-meta">
                <span>{notice.batch_name ? `Batch · ${notice.batch_name}` : notice.target_role}</span>
                <time>{new Date(notice.created_at).toLocaleDateString()}</time>
              </div>
              <h2>{notice.title}</h2>
              <p>{notice.body}</p>
              {notice.posted_by_name && <small className="muted">Posted by {notice.posted_by_name}</small>}
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState title="No notices yet" description="Center announcements and batch updates will appear here." />
      )}
    </StudentPageShell>
  )
}
