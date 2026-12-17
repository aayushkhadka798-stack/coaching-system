import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Card, Button } from '../../components/ui'
import { CreditCard } from 'lucide-react'
import StudentPageShell from '../../components/student/StudentPageShell'
import EmptyState from '../../components/shared/EmptyState'
import { listFees, listStudentPayments, initiateEsewa } from '../../api/feesApi'

const money = (v) => `NPR ${Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export default function FeesPage() {
  const [fees, setFees] = useState([])
  const [payments, setPayments] = useState([])
  const [selectedFee, setSelectedFee] = useState(null)
  const [amount, setAmount] = useState('')
  const [paying, setPaying] = useState(false)

  useEffect(() => {
    Promise.all([listFees(), listStudentPayments()])
      .then(([feeResult, paymentResult]) => {
        setFees(feeResult.data.results || feeResult.data)
        setPayments(paymentResult.data.results || paymentResult.data)
      })
      .catch(() => toast.error('Unable to load fees.'))
  }, [])

  const openPayment = (fee) => { setSelectedFee(fee); setAmount(fee.balance) }
  const pay = () => {
    if (!selectedFee || Number(amount) <= 0 || Number(amount) > Number(selectedFee.balance)) {
      return toast.error('Enter an amount within the outstanding balance.')
    }
    setPaying(true)
    initiateEsewa({ fee_id: selectedFee.id, amount }).then(({ data }) => {
      const form = document.createElement('form')
      form.method = 'POST'
      form.action = data.form_url
      Object.entries(data.fields).forEach(([name, value]) => {
        const input = document.createElement('input')
        input.type = 'hidden'
        input.name = name
        input.value = value
        form.appendChild(input)
      })
      document.body.appendChild(form)
      form.submit()
    }).catch((e) => { setPaying(false); toast.error(e.response?.data?.detail || 'Unable to start eSewa payment.') })
  }

  const totalDue = useMemo(() => fees.reduce((s, f) => s + Number(f.balance || 0), 0), [fees])
  const totalPaid = useMemo(() => fees.reduce((s, f) => s + Number(f.paid_amount || 0), 0), [fees])

  return (
    <StudentPageShell activePath="fees" title="Fees & payments">
      <header className="profile-header">
        <div>
          <p className="eyebrow">STUDENT PORTAL</p>
          <h1>My fees</h1>
          <p className="muted">View your fee balances and pay securely with eSewa Sandbox.</p>
        </div>
      </header>

      <div className="payment-summary-grid" style={{ marginBottom: 18 }}>
        <div className="payment-summary-card"><span>Outstanding balance</span><strong>{money(totalDue)}</strong><small>Across {fees.filter((f) => Number(f.balance) > 0).length} pending bills</small></div>
        <div className="payment-summary-card"><span>Total paid</span><strong>{money(totalPaid)}</strong><small>{payments.length} recorded payments</small></div>
        <div className="payment-summary-card"><span>Fee bills</span><strong>{fees.length}</strong><small>Assigned to your enrollments</small></div>
      </div>

      <div className="portal-card-grid" style={{ marginBottom: 20 }}>
        {fees.map((fee) => (
          <Card key={fee.id} className="batch-detail-card">
            <div className="batch-card-head">
              <span className={`payment-status ${fee.status === 'paid' ? 'confirmed' : fee.status === 'partial' ? 'pending' : 'failed'}`}>{fee.status}</span>
              <small className="muted">Due {fee.due_date}</small>
            </div>
            <h2>{fee.batch_name || `Fee #${fee.id}`}</h2>
            <p className="muted">{fee.course_name || 'Enrollment fee'}</p>
            <p style={{ margin: '6px 0 0' }}>Total: <strong>{money(fee.amount_due)}</strong> · Paid: {money(fee.paid_amount)}</p>
            <p style={{ margin: '4px 0 12px' }}>Balance: <strong>{money(fee.balance)}</strong></p>
            {Number(fee.balance) > 0 && (
              <Button className="esewa-button" onClick={() => openPayment(fee)}><img src="/esewa-logo.png" alt="" />Pay with eSewa</Button>
            )}
          </Card>
        ))}
        {!fees.length && <Card><p className="muted">No fee records yet.</p></Card>}
      </div>

      <Card>
        <h2 style={{ marginBottom: 12 }}>Payment history</h2>
        {payments.length ? payments.map((payment) => (
          <div className="student-list-row" key={payment.id}>
            <span>{new Date(payment.created_at).toLocaleDateString()}</span>
            <strong>{money(payment.amount)}</strong>
            <span>{payment.method === 'esewa' ? 'eSewa' : payment.method || 'Cash'} · {payment.status}</span>
          </div>
        )) : <EmptyState title="No payments recorded yet" description="Your confirmed eSewa, cash, and bank payments will appear here." />}
      </Card>

      {selectedFee && (
        <div className="dialog-backdrop">
          <section className="dialog-card" role="dialog" aria-modal="true" aria-labelledby="esewa-title">
            <img className="esewa-dialog-logo" src="/esewa-logo.png" alt="eSewa" />
            <h2 id="esewa-title">Pay with eSewa</h2>
            <p className="muted">Outstanding balance: {money(selectedFee.balance)}</p>
            <label>
              Amount
              <input className="ui-input" type="number" min="0.01" max={selectedFee.balance} step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} />
            </label>
            <div className="dialog-actions">
              <Button variant="outline" onClick={() => setSelectedFee(null)} disabled={paying}>Cancel</Button>
              <Button className="esewa-button" onClick={pay} disabled={paying}><CreditCard size={16} />{paying ? 'Redirecting...' : 'Continue to eSewa'}</Button>
            </div>
          </section>
        </div>
      )}
    </StudentPageShell>
  )
}
