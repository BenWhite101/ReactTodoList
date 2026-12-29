const PREFIX = 'firstFrets.'

export function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + key)) ?? fallback
  } catch {
    return fallback
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    // Private browsing or a full disk: the app still works, it just won't remember.
  }
}

/** Keeps each lesson's best score (0 to 100). */
export function recordScore(lessonId, percent) {
  const scores = load('scores', {})
  if ((scores[lessonId] ?? -1) >= percent) return
  save('scores', { ...scores, [lessonId]: percent })
}
