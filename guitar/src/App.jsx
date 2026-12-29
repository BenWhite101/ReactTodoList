import { useEffect, useState } from 'react'
import { findLesson } from './music/lessons.js'
import { load, save } from './storage.js'
import Home from './ui/Home.jsx'
import LessonScreen from './ui/LessonScreen.jsx'
import Mix from './ui/Mix.jsx'
import Tuner from './ui/Tuner.jsx'

const readHash = () => window.location.hash.slice(1)

/** The screen lives in the address (#tuner, #em-am...), so the phone's back button works. */
export default function App() {
  const [route, setRoute] = useState(readHash)
  const [lefty, setLefty] = useState(() => load('lefty', false))

  useEffect(() => {
    const onChange = () => {
      setRoute(readHash())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  const changeLefty = (value) => {
    setLefty(value)
    save('lefty', value)
  }

  const lesson = findLesson(route)
  if (lesson) return <LessonScreen key={lesson.id} lesson={lesson} lefty={lefty} />
  if (route === 'tuner') return <Tuner />
  if (route === 'mix-notes') return <Mix key="notes" track="notes" lefty={lefty} />
  if (route === 'mix-chords') return <Mix key="chords" track="chords" lefty={lefty} />
  return <Home lefty={lefty} onLefty={changeLefty} />
}
