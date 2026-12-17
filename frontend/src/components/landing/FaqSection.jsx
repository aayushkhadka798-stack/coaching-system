const questions = [
  ['Can students register themselves?', 'Yes. Students can register directly at /register using the unique Center Code shared by their center administrator, or sign in with Google once linked to their center.'],
  ['How do teachers get their accounts?', 'Teacher accounts are provisioned securely by the center administrator, who receives a temporary password to share with each teacher. Teachers sign in at /login.'],
  ['Does TuitionHub work on phones and tablets?', 'Yes. Both the landing page and the admin, teacher, and student dashboards adapt cleanly across desktop, tablet, and mobile screens, with light and dark theme options.'],
  ['How are fees and online payments handled?', 'Admins create fee records and can record cash or bank payments, while students can view balances and pay online using eSewa with instant transaction verification and receipts.'],
  ['Is each coaching center kept private?', 'Yes. TuitionHub is multi-tenant by center—every student, teacher, batch, attendance log, fee ledger, exam result, and notice is strictly scoped to its own center.'],
]

export default function FaqSection() {
  return <section className="landing-section faq-section" id="faq"><div className="landing-container faq-inner"><div className="section-intro"><span className="section-label">Frequently asked questions</span><h2>Good to know before you begin</h2><p>Answers on onboarding, role access, payments, and center privacy.</p></div>
    <div className="faq-list">{questions.map(([question, answer], index) => <details key={question} open={index === 0}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}</div>
  </div></section>
}
