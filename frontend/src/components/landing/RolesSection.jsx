const roles = [
  ['Admin', 'Manage center records, students, teachers, batches and payments.'],
  ['Teacher', 'View assigned batches and support the day-to-day learning routine.'],
  ['Student', 'Use your center code to join and view your learning information.'],
]

export default function RolesSection() {
  return <section className="landing-section roles-section" id="roles"><div className="landing-container"><div className="section-intro centered"><span className="section-label">One center, three roles</span><h2>Everyone has a place here</h2><p>Purposeful access for the people who keep learning moving.</p></div>
    <div className="roles-grid">{roles.map(([title, copy], index) => <article className="role-card" key={title}><span className="role-index">0{index + 1}</span><span className="role-tag">Tuition Hub</span><h3>{title}</h3><p>{copy}</p></article>)}</div>
  </div></section>
}
