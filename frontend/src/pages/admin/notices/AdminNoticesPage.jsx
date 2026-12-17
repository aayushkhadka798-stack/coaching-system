import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Bell, Pencil, Plus, Trash2 } from 'lucide-react'
import AdminPageShell from '../../../components/dashboard/AdminPageShell'
import PageHeader from '../../../components/shared/PageHeader'
import ConfirmDialog from '../../../components/shared/ConfirmDialog'
import EmptyState from '../../../components/shared/EmptyState'
import { Button, Card } from '../../../components/ui'
import { listBatches } from '../../../api/academicsApi'
import { createNotice, deleteNotice, listManagedNotices, updateNotice } from '../../../api/noticesApi'

const targetLabels = { all: 'Everyone', teacher: 'Teachers', student: 'Students' }

export default function AdminNoticesPage() {
  const [notices, setNotices] = useState([])
  const [batches, setBatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all_filter')
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ title: '', body: '', target_role: 'all', batch: '' })

  const load = () => {
    setLoading(true)
    return Promise.all([listManagedNotices({ page_size: 100 }), listBatches({ page_size: 100 })])
      .then(([noticeRes, batchRes]) => {
        setNotices(noticeRes.data.results || noticeRes.data)
        setBatches(batchRes.data.results || batchRes.data)
      })
      .catch(() => toast.error('Unable to load notices.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const filtered = useMemo(() => notices.filter((item) => {
    const matchesTarget = filter === 'all_filter' || item.target_role === filter
    const text = `${item.title} ${item.body} ${item.batch_name || ''}`.toLowerCase()
    return matchesTarget && (!search || text.includes(search.toLowerCase()))
  }), [notices, filter, search])

  const openCreate = () => {
    setEditing(null)
    setForm({ title: '', body: '', target_role: 'all', batch: '' })
    setDialogOpen(true)
  }

  const openEdit = (notice) => {
    setEditing(notice)
    setForm({
      title: notice.title,
      body: notice.body,
      target_role: notice.target_role,
      batch: notice.batch ? String(notice.batch) : '',
    })
    setDialogOpen(true)
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    setSaving(true)
    const payload = {
      title: form.title,
      body: form.body,
      target_role: form.target_role,
      batch: form.batch ? Number(form.batch) : null,
    }
    const op = editing ? updateNotice(editing.id, payload) : createNotice(payload)
    op.then(() => {
      toast.success(editing ? 'Notice updated.' : 'Notice published.')
      setDialogOpen(false)
      load()
    })
      .catch((error) => toast.error(error.response?.data?.detail || 'Unable to save notice.'))
      .finally(() => setSaving(false))
  }

  const handleDelete = () => {
    deleteNotice(confirmDelete.id)
      .then(() => {
        toast.success('Notice deleted.')
        setConfirmDelete(null)
        load()
      })
      .catch(() => toast.error('Unable to delete notice.'))
  }

  return (
    <AdminPageShell activePath="notices" title="Notices">
      <PageHeader title="Center notices" description="Publish announcements to everyone, teachers, students, or a specific batch." actionLabel="Publish notice" onAction={openCreate} />
      <Card className="payment-tracker" style={{ marginBottom: 18 }}>
        <div className="payment-toolbar">
          <div className="payment-tabs">
            {[['all_filter', 'All'], ['all', 'Everyone'], ['student', 'Students'], ['teacher', 'Teachers']].map(([key, label]) => (
              <button key={key} type="button" className={filter === key ? 'active' : ''} onClick={() => setFilter(key)}>
                {label}
              </button>
            ))}
          </div>
          <div className="payment-filters">
            <input aria-label="Search notices" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search notice title or content" />
          </div>
        </div>
      </Card>

      {loading ? (
        <Card><div className="skeleton-row" /></Card>
      ) : filtered.length ? (
        <div className="notices-grid">
          {filtered.map((notice) => (
            <Card key={notice.id} className="notice-manage-card">
              <div className="notice-meta">
                <span>{targetLabels[notice.target_role] || notice.target_role}{notice.batch_name ? ` · ${notice.batch_name}` : ''}</span>
                <time>{new Date(notice.created_at).toLocaleDateString()}</time>
              </div>
              <h2>{notice.title}</h2>
              <p>{notice.body}</p>
              <div className="notice-card-footer">
                <small className="muted">Posted by {notice.posted_by_name}</small>
                <div className="row-actions">
                  <button type="button" aria-label="Edit notice" onClick={() => openEdit(notice)}><Pencil size={15} /></button>
                  <button type="button" aria-label="Delete notice" onClick={() => setConfirmDelete(notice)}><Trash2 size={15} /></button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState title="No notices published yet" description="Create your first center notice to keep teachers and students updated." />
      )}

      {dialogOpen && (
        <div className="dialog-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setDialogOpen(false)}>
          <section className="dialog-card form-dialog" role="dialog" aria-modal="true" aria-labelledby="notice-dialog-title">
            <div className="dialog-icon"><Bell size={20} /></div>
            <h2 id="notice-dialog-title">{editing ? 'Edit notice' : 'Publish notice'}</h2>
            <form className="dialog-form" onSubmit={handleSubmit}>
              <label>
                <span>Title</span>
                <input className="ui-input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Friday Mock Test Schedule" />
              </label>
              <label>
                <span>Audience</span>
                <select className="ui-input" value={form.target_role} onChange={(e) => setForm({ ...form, target_role: e.target.value })}>
                  <option value="all">Everyone</option>
                  <option value="student">Students only</option>
                  <option value="teacher">Teachers only</option>
                </select>
              </label>
              <label>
                <span>Specific batch (optional)</span>
                <select className="ui-input" value={form.batch} onChange={(e) => setForm({ ...form, batch: e.target.value })}>
                  <option value="">All center batches</option>
                  {batches.map((b) => <option key={b.id} value={b.id}>{b.name} ({b.course_name})</option>)}
                </select>
              </label>
              <label>
                <span>Message</span>
                <textarea className="ui-input" rows={4} required value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder="Write the announcement details..." />
              </label>
              <div className="dialog-actions">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={saving}><Plus size={15} />{saving ? 'Saving...' : editing ? 'Save notice' : 'Publish notice'}</Button>
              </div>
            </form>
          </section>
        </div>
      )}

      <ConfirmDialog open={Boolean(confirmDelete)} title="Delete notice?" description={`Remove "${confirmDelete?.title}"?`} onCancel={() => setConfirmDelete(null)} onConfirm={handleDelete} />
    </AdminPageShell>
  )
}
