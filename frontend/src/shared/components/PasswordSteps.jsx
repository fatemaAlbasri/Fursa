// steps bar on forgot / reset password
const STEPS = ['Email', 'Check email', 'New password']

export default function PasswordSteps({ step }) {
  return (
    <ol className="pw-steps" aria-label="Steps">
      {STEPS.map((name, i) => {
        const n = i + 1
        return (
          <li
            key={name}
            className={n <= step ? 'pw-steps__item pw-steps__item--on' : 'pw-steps__item'}
            aria-current={n === step ? 'step' : undefined}
          >
            <span className="pw-steps__bar" />
            {n} · {name}
          </li>
        )
      })}
    </ol>
  )
}
