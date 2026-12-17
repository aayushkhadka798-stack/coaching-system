import { useEffect, useState } from 'react'
import { Card, Button } from '../../components/ui'
import StudentPageShell from '../../components/student/StudentPageShell'
import EmptyState from '../../components/shared/EmptyState'
import { listStudentResults } from '../../api/studentApi'

export default function StudentResultsPage() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    listStudentResults()
      .then(({ data }) => setRows(data.results || data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const average = rows.length ? (rows.reduce((sum, r) => sum + Number(r.percentage || 0), 0) / rows.length).toFixed(1) : null

  return (
    <StudentPageShell activePath="results" title="Results">
      <header className="profile-header">
        <div>
          <p className="eyebrow">STUDENT PORTAL</p>
          <h1>Exam results</h1>
          <p className="muted">Review marks, percentages, and grades{average ? ` · Overall average: ${average}%` : ''}.</p>
        </div>
        <Button variant="outline" onClick={() => window.print()}>Print report card</Button>
      </header>
      <Card>
        {loading ? (
          <div className="skeleton-row" />
        ) : rows.length ? (
          <div className="student-results-table">
            {rows.map((row) => (
              <div className="student-list-row results-row" key={row.id}>
                <span><strong>{row.exam}</strong><small>{row.batch_name ? `${row.batch_name} · ` : ''}{row.exam_date}</small></span>
                <strong>{row.marks_obtained} / {row.total_marks}</strong>
                <span>{row.percentage}%</span>
                <span className="grade-badge">{row.grade}</span>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState title="No exam results yet" description="Your marks and report cards will appear here once your teachers publish exam grades." />
        )}
      </Card>
    </StudentPageShell>
  )
}
