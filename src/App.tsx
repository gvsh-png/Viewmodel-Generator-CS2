import { useEffect, useState } from 'react'
import stateSeed from '../data/state.json'

const TARGET_URL =
  'https://www.politiet.no/politiloggen/hendelse/26cq3c/oslo-politidistrikt-andre-hendelser-oslo-grunerlokka'

interface Message {
  id: string
  text: string
  createdOn: string
}

interface MonitorState {
  title: string
  district: string
  isActive: boolean
  updatedOn: string
  lastMessageOn: string
  messageCount: number
  messages: Message[]
  lastCheckedAt: string | null
  lastNotifiedAt: string | null
}

function formatDateTime(iso: string | null) {
  if (!iso) return 'Ikke sjekket ennå'
  return new Intl.DateTimeFormat('nb-NO', {
    timeZone: 'Europe/Oslo',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(iso))
}

function formatMessageTime(iso: string) {
  return new Intl.DateTimeFormat('nb-NO', {
    timeZone: 'Europe/Oslo',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}

export default function App() {
  const [state, setState] = useState<MonitorState>(stateSeed as MonitorState)

  useEffect(() => {
    fetch('/data/state.json')
      .then((response) => (response.ok ? response.json() : stateSeed))
      .then((data) => setState(data as MonitorState))
      .catch(() => setState(stateSeed as MonitorState))
  }, [])

  const sortedMessages = [...state.messages].sort(
    (a, b) => new Date(b.createdOn).getTime() - new Date(a.createdOn).getTime(),
  )

  return (
    <div className="page">
      <header className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Politiloggen Monitor</p>
          <h1>{state.title}</h1>
          <p className="lede">
            Overvåker hendelsen automatisk og sender Discord-varsel når
            politiet publiserer nye oppdateringer.
          </p>
        </div>
        <div className={`status-pill ${state.isActive ? 'active' : 'closed'}`}>
          {state.isActive ? 'Saken pågår' : 'Saken avsluttet'}
        </div>
      </header>

      <section className="meta-grid">
        <article>
          <span>Distrikt</span>
          <strong>{state.district}</strong>
        </article>
        <article>
          <span>Siste melding</span>
          <strong>{formatDateTime(state.lastMessageOn)}</strong>
        </article>
        <article>
          <span>Sist sjekket</span>
          <strong>{formatDateTime(state.lastCheckedAt)}</strong>
        </article>
        <article>
          <span>Discord-varsel</span>
          <strong>{formatDateTime(state.lastNotifiedAt)}</strong>
        </article>
      </section>

      <section className="messages">
        <div className="section-head">
          <h2>Meldinger</h2>
          <span>{state.messageCount} totalt</span>
        </div>
        <div className="message-list">
          {sortedMessages.map((message) => (
            <article className="message-card" key={message.id}>
              <time>{formatMessageTime(message.createdOn)}</time>
              <p>{message.text}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="footer">
        <a href={TARGET_URL} target="_blank" rel="noreferrer">
          Åpne hendelsen på politiet.no
        </a>
        <span>Sjekkes hvert 3. minutt via GitHub Actions</span>
      </footer>
    </div>
  )
}
