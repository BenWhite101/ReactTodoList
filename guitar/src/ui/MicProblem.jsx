const TEXT = {
  paused: ['Listening is paused', 'The microphone switches off when you leave the app.'],
  blocked: ['The microphone is blocked', 'Allow it for this page in your browser or phone settings, then try again.'],
  missing: ['No microphone found', 'Your browser isn’t offering one. The page must be opened over https.'],
  failed: ['The microphone didn’t start', 'Another app may be using it. Close that app and try again.']
}

/** Shown instead of the listening line when we can't hear. */
export default function MicProblem({ status, onRetry }) {
  const [title, detail] = TEXT[status]
  return (
    <div className="mic-problem" role="alert">
      <p>
        <strong>{title}.</strong> {detail}
      </p>
      <button className="button" onClick={onRetry}>
        {status === 'paused' ? 'Start listening' : 'Try again'}
      </button>
    </div>
  )
}
