import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Award, Pencil, Plus, Save, Trash2 } from 'lucide-react'
import TeacherPageShell from '../../components/teacher/TeacherPageShell'
import { Button, Card } from '../../components/ui'
import ConfirmDialog from '../../components/shared/ConfirmDialog'
import EmptyState from '../../components/shared/EmptyState'
import { listBatches } from '../../api/academicsApi'
import { createExam, deleteExam, getExamResults, listExams, saveExamResults, updateExam } from '../../api/examsApi'

function previewGrade(marks, total) {
  const m = Number(marks)
  const t = Number(total)
  if (marks === '' || Number.isNaN(m) || !t) return '—'
  const pct = (m / t) * 100
  const grade = pct >= 90 ? 'A+' : pct >= 80 ? 'A' : pct >= 70 ? 'B+' : pct >= 60 ? 'B' : pct >= 50 ? 'C' : 'F'
  return `${pct.toFixed(1)}% (${grade})`
}

export default function TeacherExamsPage() {
  const [exams, setExams] = useState([])
  const [batches, setBatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [form, setForm] = useState({ batch: '', title: '', exam_date: '', total_marks: '100' })
  const [gradingExam, setGradingExam] = useState(null)
  const [gradeRows, setGradeRows] = useState([])
  const [saving, setSaving] = useState(false)

  const load = () => {
    setLoading(true)
    return Promise.all([listExams({ page_size: 100 }), listBatches({ page_size: 100 })])
      .then(([examRes, batchRes]) => {
        setExams(examRes.data.results || examRes.data)
        setBatches(batchRes.data.results || batchRes.data)
      })
      .catch(() => toast.error('Unable to load exams.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const openCreate = () => {
    setEditing(null)
    setForm({ batch: batches[0] ? String(batches[0].id) : '', title: '', exam_date: '', total_marks: '100' })
    setDialogOpen(true)
  }

  const openEdit = (exam) => {
    setEditing(exam)
    setForm({ batch: String(exam.batch), title: exam.title, exam_date: exam.exam_date, total_marks: String(exam.total_marks) })
    setDialogOpen(true)
  }

  const handleSaveExam = (event) => {
    event.preventDefault()
    setSaving(true)
    const payload = { ...form, batch: Number(form.batch) }
    const op = editing ? updateExam(editing.id, payload) : createExam(payload)
    op.then(() => {
      toast.success(editing ? 'Exam updated.' : 'Exam created.')
      setDialogOpen(false)
      load()
    })
      .catch((error) => toast.error(error.response?.data?.detail || 'Unable to save exam.'))
      .finally(() => setSaving(false))
  }

  const handleDelete = () => {
    deleteExam(confirmDelete.id)
      .then(() => {
        toast.success('Exam deleted.')
        setConfirmDelete(null)
        load()
      })
      .catch(() => {
        toast.error('Cannot delete an exam that already has student results.')
        setConfirmDelete(null)
      })
  }

  const openGrading = (exam) => {
    getExamResults(exam.id)
      .then(({ data }) => {
        setGradingExam(data.exam)
        setGradeRows(data.students)
      })
      .catch(() => toast.error('Unable to load grading sheet.'))
  }

  const updateMarks = (studentId, val) => {
    setGradeRows((prev) => prev.map((row) => (row.student_id === studentId ? { ...row, marks_obtained: val } : row)))
  }

  const handleSaveMarks = (event) => {
    event.preventDefault()
    setSaving(true)
    saveExamResults(gradingExam.id, {
      results: gradeRows.map((row) => ({ student_id: row.student_id, marks_obtained: row.marks_obtained })),
    })
      .then(({ data }) => {
        setGradeRows(data.students)
        toast.success('Exam results saved.')
        load()
      })
      .catch((error) => toast.error(error.response?.data?.detail || 'Unable to save marks.'))
      .finally(() => setSaving(false))
  }

  return (
    <TeacherPageShell activePath="exams" title="Exams">
      <header className="profile-header">
        <div>
          <p className="eyebrow">TEACHER PORTAL</p>
          <h1>Exams &amp; grading</h1>
          <p className="muted">Create assessments for your batches and record student marks.</p>
        </div>
        <Button onClick={openCreate} disabled={!batches.length}><Plus size={16} />Create exam</Button>
      </header>

      {loading ? (
        <Card><div className="skeleton-row" /></Card>
      ) : exams.length ? (
        <div className="portal-card-grid">
          {exams.map((exam) => (
            <Card key={exam.id} className="batch-detail-card">
              <div className="batch-card-head">
                <span className="ui-badge">{exam.batch_name}</span>
                <span className="muted" style={{ fontSize: 12 }}>{exam.exam_date}</span>
              </div>
              <h2>{exam.title}</h2>
              <p className="muted">{exam.course_name} · Total marks: {exam.total_marks} · {exam.results_count} graded</p>
              <div className="batch-card-actions">
                <Button onClick={() => openGrading(exam)}><Award size={15} /> Enter marks</Button>
                <Button variant="outline" onClick={() => openEdit(exam)} aria-label={`Edit ${exam.title}`}><Pencil size={15} /></Button>
                <Button variant="outline" onClick={() => setConfirmDelete(exam)} aria-label={`Delete ${exam.title}`}><Trash2 size={15} /></Button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState title="No exams created yet" description="Create an exam for one of your assigned batches to begin grading." />
      )}

      {dialogOpen && (
        <div className="dialog-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setDialogOpen(false)}>
          <section className="dialog-card form-dialog" role="dialog" aria-modal="true" aria-labelledby="exam-dialog-title">
            <div className="dialog-icon"><Award size={20} /></div>
            <h2 id="exam-dialog-title">{editing ? 'Edit exam' : 'Create exam'}</h2>
            <form className="dialog-form" onSubmit={handleSaveExam}>
              <label>
                <span>Batch</span>
                <select className="ui-input" required value={form.batch} onChange={(e) => setForm({ ...form, batch: e.target.value })}>
                  {batches.map((b) => <option key={b.id} value={b.id}>{b.name} ({b.course_name})</option>)}
                </select>
              </label>
              <label>
                <span>Exam title</span>
                <input className="ui-input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Unit Test 1 — Algebra" />
              </label>
              <label>
                <span>Exam date</span>
                <input className="ui-input" type="date" required value={form.exam_date} onChange={(e) => setForm({ ...form, exam_date: e.target.value })} />
              </label>
              <label>
                <span>Total marks</span>
                <input className="ui-input" type="number" min="1" step="0.01" required value={form.total_marks} onChange={(e) => setForm({ ...form, total_marks: e.target.value })} />
              </label>
              <div className="dialog-actions">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save exam'}</Button>
              </div>
            </form>
          </section>
        </div>
      )}

      {gradingExam && (
        <div className="dialog-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setGradingExam(null)}>
          <section className="dialog-card" style={{ width: 'min(100%, 620px)' }} role="dialog" aria-modal="true" aria-labelledby="grading-title">
            <h2 id="grading-title">Marks · {gradingExam.title}</h2>
            <p className="muted">{gradingExam.batch_name} · Out of {gradingExam.total_marks} marks</p>
            <form onSubmit={handleSaveMarks}>
              {gradeRows.length ? (
                <div className="grading-list">
                  {gradeRows.map((row) => (
                    <div className="grading-row" key={row.student_id}>
                      <div>
                        <strong>{row.student_name}</strong>
                        <small className="muted" style={{ display: 'block' }}>{row.student_email}</small>
                      </div>
                      <input
                        className="ui-input"
                        type="number"
                        min="0"
                        max={gradingExam.total_marks}
                        step="0.01"
                        placeholder="Marks"
                        value={row.marks_obtained}
                        onChange={(e) => updateMarks(row.student_id, e.target.value)}
                      />
                      <span className="grade-preview">{previewGrade(row.marks_obtained, gradingExam.total_marks)}</span>
                    </div>
                  ))}
                </div>
              ) : <p className="muted">No active students enrolled in this batch.</p>}
              <div className="dialog-actions">
                <Button type="button" variant="outline" onClick={() => setGradingExam(null)}>Close</Button>
                {gradeRows.length > 0 && <Button type="submit" disabled={saving}><Save size={15} />{saving ? 'Saving...' : 'Save marks'}</Button>}
              </div>
            </form>
          </section>
        </div>
      )}

      <ConfirmDialog open={Boolean(confirmDelete)} title="Delete exam?" description={`Remove "${confirmDelete?.title}"?`} onCancel={() => setConfirmDelete(null)} onConfirm={handleDelete} />
    </TeacherPageShell>
  )
}
