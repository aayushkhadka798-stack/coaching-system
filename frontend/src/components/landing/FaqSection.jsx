const questions = [
  ['Can students register themselves?', 'Yes. Student registration is available with the unique center code provided by the center administrator. Teacher accounts are created by an admin.'],
  ['Does Tuition Hub support mobile devices?', 'Mobile support details are not specified in the project. Please check with your center about the devices and browsers they use.'],
  ['How much does Tuition Hub cost?', 'Pricing has not been published in the project. Please contact your center administrator for current pricing information.'],
]

export default function FaqSection() {
  return <section className="landing-section faq-section" id="faq"><div className="landing-container faq-inner"><div className="section-intro"><span className="section-label">Frequently asked questions</span><h2>Good to know before you begin</h2></div>
    <div className="faq-list">{questions.map(([question, answer], index) => <details key={question} open={index === 0}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}</div>
  </div></section>
}
