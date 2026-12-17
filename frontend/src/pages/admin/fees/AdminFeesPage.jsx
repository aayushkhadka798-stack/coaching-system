import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { CreditCard, Plus, Trash2, Wallet } from 'lucide-react'
import AdminPageShell from '../../../components/dashboard/AdminPageShell'
import PageHeader from '../../../components/shared/PageHeader'
import EmptyState from '../../../components/shared/EmptyState'
import ConfirmDialog from '../../../components/shared/ConfirmDialog'
import { Button, Card } from '../../../components/ui'
import { listEnrollments } from '../../../api/academicsApi'
import { createFee, deleteFee, listFees, recordManualPayment } from '../../../api/feesApi'

const money = (value) => `NPR ${Number(value || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export default function AdminFeesPage() {
  const [fees, setFees] = useState([])
  const [enrollments, setEnrollments] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [createOpen, setCreateOpen] = useState(false)
  const [paymentFee, setPaymentFee] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [saving, setSaving] = useState(false)

  const [newFee, setNewFee] = useState({ enrollment: '', amount_due: '', due_date: '' })
  const [paymentForm, setPaymentForm] = useState({ amount: '', method: 'cash', transaction_reference: '' })

  const load = () => {
    setLoading(true)
    return Promise.all([listFees(), listEnrollments({ status: 'active', page_size: 100 })])
      .then(([feeRes, enrRes]) => {
        setFees(feeRes.data.results || feeRes.data)
        setEnrollments(enrRes.data.results || enrRes.data)
      })
      .catch(() => toast.error('Unable to load fee records.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const filtered = useMemo(() => fees.filter((fee) => {
    const text = `${fee.student?.name || ''} ${fee.student?.email || ''} ${fee.batch_name || ''} ${fee.course_name || ''} #${fee.id}`.toLowerCase()
    const matchesSearch = !search || text.includes(search.toLowerCase())
    const matchesStatus = statusFilter === 'all' || fee.status === statusFilter
    return matchesSearch && matchesStatus
  }), [fees, search, statusFilter])

  const totals = useMemo(() => {
    const billed = fees.reduce((sum, f) => sum + Number(f.amount_due || 0), 0)
    const collected = fees.reduce((sum, f) => sum + Number(f.paid_amount || 0), 0)
    const pending = fees.reduce((sum, f) => sum + Number(f.balance || 0), 0)
    const unpaidCount = fees.filter((f) => Number(f.balance) > 0).length
    return { billed, collected, pending, unpaidCount }
  }, [fees])

  const handleCreate = (event) => {
    event.preventDefault()
    setSaving(true)
    createFee(newFee)
      .then(() => {
        toast.success('Fee record created.')
        setCreateOpen(false)
        setNewFee({ enrollment: '', amount_due: '', due_date: '' })
        load()
      })
      .catch((error) => toast.error(error.response?.data?.detail || 'Unable to create fee record.'))
      .finally(() => setSaving(false))
  }

  const openPayment = (fee) => {
    setPaymentFee(fee)
    setPaymentForm({ amount: fee.balance, method: 'cash', transaction_reference: '' })
  }

  const handleRecordPayment = (event) => {
    event.preventDefault()
    setSaving(true)
    recordManualPayment(paymentFee.id, paymentForm)
      .then(() => {
        toast.success('Payment recorded and fee updated.')
        setPaymentFee(null)
        load()
      })
      .catch((error) => toast.error(error.response?.data?.detail || 'Unable to record payment.'))
      .finally(() => setSaving(false))
  }

  const handleDelete = () => {
    deleteFee(deleteTarget.id)
      .then(() => {
        toast.success('Fee record deleted.')
        setDeleteTarget(null)
        load()
      })
      .catch((error) => {
        toast.error(error.response?.data?.detail || 'Unable to delete fee record.')
        setDeleteTarget(null)
      })
  }

  return (
    <AdminPageShell activePath="fees" title="Fees">
      <PageHeader title="Fee management" description="Create student fee bills, monitor due dates, and record cash or bank payments." actionLabel="Create fee" onAction={() => setCreateOpen(true)} />
      <div className="payment-summary-grid">
        <div className="payment-summary-card"><span>Total billed</span><strong>{money(totals.billed)}</strong><small>{fees.length} fee records</small></div>
        <div className="payment-summary-card"><span>Total collected</span><strong>{money(totals.collected)}</strong><small>Confirmed cash, bank &amp; eSewa</small></div>
        <div className="payment-summary-card"><span>Outstanding balance</span><strong>{money(totals.pending)}</strong><small>{totals.unpaidCount} fees awaiting payment</small></div>
      </div>

      <Card className="payment-tracker">
        <div className="payment-toolbar">
          <div className="payment-tabs">
            {['all', 'unpaid', 'partial', 'paid'].map((status) => (
              <button key={status} type="button" className={statusFilter === status ? 'active' : ''} onClick={() => setStatusFilter(status)}>
                {status === 'all' ? 'All fees' : status.charAt(0).toUpperCase() + status.slice(1)}
                <b>{status === 'all' ? fees.length : fees.filter((f) => f.status === status).length}</b>
              </button>
            ))}
          </div>
          <div className="payment-filters">
            <input aria-label="Search fees" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search student, batch or fee #" />
          </div>
        </div>

        {loading ? (
          <div style={{ padding: 20 }}><div className="skeleton-row" /></div>
        ) : filtered.length ? (
          <div className="payment-ledger">
            <div className="payment-ledger-head">
              <span>Student</span><span>Batch / Fee</span><span>Due / Paid</span><span>Balance</span><span>Status</span><span>Actions</span>
            </div>
            {filtered.map((fee) => (
              <div className="payment-ledger-row" key={fee.id}>
                <div className="student-payment">
                  <span className="payment-avatar">{(fee.student?.name || fee.student?.email || 'S')[0].toUpperCase()}</span>
                  <div><strong>{fee.student?.name || 'Student'}</strong><small>{fee.student?.email}</small></div>
                </div>
                <div><strong>Fee #{fee.id}</strong><small>{fee.batch_name || fee.course_name || 'Enrollment'}</small></div>
                <div><strong>{money(fee.amount_due)}</strong><small>Paid: {money(fee.paid_amount)} · Due {fee.due_date}</small></div>
                <strong>{money(fee.balance)}</strong>
                <span className={`payment-status ${fee.status === 'paid' ? 'confirmed' : fee.status === 'partial' ? 'pending' : 'failed'}`}>{fee.status}</span>
                <div className="row-actions">
                  {Number(fee.balance) > 0 && (
                    <button type="button" className="text-action" onClick={() => openPayment(fee)} title="Record cash or bank payment">
                      <Wallet size={15} /> Pay
                    </button>
                  )}
                  {Number(fee.paid_amount) === 0 && (
                    <button type="button" aria-label={`Delete fee #${fee.id}`} onClick={() => setDeleteTarget(fee)}><Trash2 size={15} /></button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState title="No fee records found" description="Create a fee record for an active enrollment or adjust your filter." />
        )}
      </Card>

      {createOpen && (
        <div className="dialog-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setCreateOpen(false)}>
          <section className="dialog-card form-dialog" role="dialog" aria-modal="true" aria-labelledby="create-fee-title">
            <div className="dialog-icon"><Plus size={20} /></div>
            <h2 id="create-fee-title">Create fee record</h2>
            <form className="dialog-form" onSubmit={handleCreate}>
              <label>
                <span>Student enrollment</span>
                <select className="ui-input" required value={newFee.enrollment} onChange={(e) => setNewFee({ ...newFee, enrollment: e.target.value })}>
                  <option value="">Select active enrollment</option>
                  {enrollments.map((enr) => (
                    <option key={enr.id} value={enr.id}>
                      {enr.student_name || enr.student_email} — {enr.batch_name || `Batch #${enr.batch}`}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Amount due (NPR)</span>
                <input className="ui-input" type="number" min="1" step="0.01" required value={newFee.amount_due} onChange={(e) => setNewFee({ ...newFee, amount_due: e.target.value })} placeholder="e.g. 3500" />
              </label>
              <label>
                <span>Due date</span>
                <input className="ui-input" type="date" required value={newFee.due_date} onChange={(e) => setNewFee({ ...newFee, due_date: e.target.value })} />
              </label>
              <div className="dialog-actions">
                <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={saving}>{saving ? 'Creating...' : 'Create fee'}</Button>
              </div>
            </form>
          </section>
        </div>
      )}

      {paymentFee && (
        <div className="dialog-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setPaymentFee(null)}>
          <section className="dialog-card form-dialog" role="dialog" aria-modal="true" aria-labelledby="record-pay-title">
            <div className="dialog-icon"><CreditCard size={20} /></div>
            <h2 id="record-pay-title">Record cash / bank payment</h2>
            <p className="muted">{paymentFee.student?.name} · Outstanding balance: {money(paymentFee.balance)}</p>
            <form className="dialog-form" onSubmit={handleRecordPayment}>
              <label>
                <span>Amount (NPR)</span>
                <input className="ui-input" type="number" min="0.01" max={paymentFee.balance} step="0.01" required value={paymentForm.amount} onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })} />
              </label>
              <label>
                <span>Payment method</span>
                <select className="ui-input" value={paymentForm.method} onChange={(e) => setPaymentForm({ ...paymentForm, method: e.target.value })}>
                  <option value="cash">Cash</option>
                  <option value="bank">Bank transfer</option>
                </select>
              </label>
              <label>
                <span>Reference / Receipt note (optional)</span>
                <input className="ui-input" type="text" value={paymentForm.transaction_reference} onChange={(e) => setPaymentForm({ ...paymentForm, transaction_reference: e.target.value })} placeholder="e.g. Receipt #104 or Bank ref" />
              </label>
              <div className="dialog-actions">
                <Button type="button" variant="outline" onClick={() => setPaymentFee(null)}>Cancel</Button>
                <Button type="submit" disabled={saving}>{saving ? 'Recording...' : 'Confirm payment'}</Button>
              </div>
            </form>
          </section>
        </div>
      )}

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete fee record?" description={`This permanently removes Fee #${deleteTarget?.id}.`} onCancel={() => setDeleteTarget(null)} onConfirm={handleDelete} />
    </AdminPageShell>
  )
}
