export default function TopBar({ title, children }) {
  return (
    <header className="top-bar">
      <a className="back" href="#" aria-label="Back to lessons">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M15 5l-7 7 7 7" />
        </svg>
      </a>
      {title && <h1>{title}</h1>}
      {children}
    </header>
  )
}
