import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Bell, Plus, Trash2 } from 'lucide-react'
import TeacherPageShell from '../../components/teacher/TeacherPageShell'
import { Button, Card } from '../../components/ui'
import EmptyState from '../../components/shared/EmptyState'
import { listBatches } from '../../api/academicsApi'
import { createNotice, deleteNotice, listTeacherNotices, markTeacherNoticeRead } from '../../api/noticesApi'

export default function TeacherNoticesPage() {
  const [notices, setNotices] = useState([])
  const [batches, setBatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ title: '', body: '', batch: '' })

  const load = () => {
    setLoading(true)
    return Promise.all([listTeacherNotices(), listBatches({ page_size: 100 })])
      .then(([noticeRes, batchRes]) => {
        setNotices(noticeRes.data.results || noticeRes.data)
        const batchList = batchRes.data.results || batchRes.data
        setBatches(batchList)
        if (!form.batch && batchList.length) setForm((prev) => ({ ...prev, batch: String(batchList[0].id) }))
      })
      .catch(() => toast.error('Unable to load notices.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const markRead = (notice) => {
    if (!notice.is_read) {
      markTeacherNoticeRead(notice.id).then(load).catch(() => {})
    }
  }

  const handlePublish = (event) => {
    event.preventDefault()
    setSaving(true)
    createNotice({ title: form.title, body: form.body, target_role: 'student', batch: Number(form.batch) })
      .then(() => {
        toast.success('Batch announcement published.')
        setDialogOpen(false)
        setForm({ title: '', body: '', batch: batches[0] ? String(batches[0].id) : '' })
        load()
      })
      .catch((error) => toast.error(error.response?.data?.detail || error.response?.data?.batch?.[0] || 'Unable to publish notice.'))
      .finally(() => setSaving(false))
  }

  const handleDelete = (id, event) => {
    event.stopPropagation()
    deleteNotice(id).then(() => { toast.success('Announcement removed.'); load() }).catch(() => toast.error('Only notices you posted can be deleted.'))
  }

  const unreadCount = notices.filter((n) => !n.is_read).length

  return (
    <TeacherPageShell activePath="notices" title="Notices">
      <header className="profile-header">
        <div>
          <p className="eyebrow">TEACHER PORTAL</p>
          <h1>Notices &amp; announcements</h1>
          <p className="muted">Read center announcements and send updates to your assigned batches.</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="ui-badge" style={{ margin: 0 }}>{unreadCount} unread</span>
          <Button onClick={() => setDialogOpen(true)} disabled={!batches.length}><Plus size={16} />Post batch notice</Button>
        </div>
      </header>

      {loading ? (
        <Card><div className="skeleton-row" /></Card>
      ) : notices.length ? (
        <div className="student-notice-list">
          {notices.map((notice) => (
            <Card key={notice.id} className={notice.is_read ? '' : 'notice-unread'} onClick={() => markRead(notice)}>
              <div className="notice-meta">
                <span>{notice.batch_name ? `Batch · ${notice.batch_name}` : notice.target_role}</span>
                <time>{new Date(notice.created_at).toLocaleDateString()}</time>
              </div>
              <h2>{notice.title}</h2>
              <p>{notice.body}</p>
              <div className="notice-card-footer">
                <small className="muted">Posted by {notice.posted_by_name}</small>
                {notice.batch && (
                  <button type="button" className="icon-ghost-btn" aria-label="Delete announcement" onClick={(e) => handleDelete(notice.id, e)}><Trash2 size={15} /></button>
                )}
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState title="No notices yet" description="Center updates and your batch announcements will appear here." />
      )}

      {dialogOpen && (
        <div className="dialog-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setDialogOpen(false)}>
          <section className="dialog-card form-dialog" role="dialog" aria-modal="true" aria-labelledby="t-notice-title">
            <div className="dialog-icon"><Bell size={20} /></div>
            <h2 id="t-notice-title">Post batch announcement</h2>
            <form className="dialog-form" onSubmit={handlePublish}>
              <label>
                <span>Assigned batch</span>
                <select className="ui-input" required value={form.batch} onChange={(e) => setForm({ ...form, batch: e.target.value })}>
                  {batches.map((b) => <option key={b.id} value={b.id}>{b.name} ({b.course_name})</option>)}
                </select>
              </label>
              <label>
                <span>Title</span>
                <input className="ui-input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Bring geometry set tomorrow" />
              </label>
              <label>
                <span>Message</span>
                <textarea className="ui-input" rows={4} required value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder="Write announcement for your batch students..." />
              </label>
              <div className="dialog-actions">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={saving}>{saving ? 'Publishing...' : 'Publish'}</Button>
              </div>
            </form>
          </section>
        </div>
      )}
    </TeacherPageShell>
  )
}
