const steps = [
  ['1', 'Add your batches', 'Set up courses and the batches your center runs.'],
  ['2', 'Enrol students', 'Add students or invite them to register with your center code.'],
  ['3', 'Run each day', 'Keep attendance, fees, results and notices close at hand.'],
]

export default function HowItWorks() {
  return <section className="landing-section how-section" id="how-it-works"><div className="landing-container"><div className="section-intro"><span className="section-label">How it works</span><h2>A clear start for your center</h2></div>
    <div className="steps-grid">{steps.map(([number, title, copy]) => <article className="step-card" key={number}><div className="step-number">{number}</div><h3>{title}</h3><p>{copy}</p></article>)}</div>
  </div></section>
}
