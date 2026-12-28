import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, MessageSquare, Send } from 'lucide-react'
import { Footer, Header } from '../components/SiteShell'
import { resolvePropertyById, getOrCreateThread, getUserDisplayLabel, markThreadRead, resolvePropertyName, sendChatMessage, useChatThreads, useDemoUser } from '../services'

export function MessagesInbox({
  mode,
  initialThreadId,
  notify,
}: {
  mode: 'tenant' | 'owner'
  initialThreadId?: string
  notify?: (message: string) => void
}) {
  const user = useDemoUser()
  const threads = useChatThreads()
  const [selectedId, setSelectedId] = useState(initialThreadId || '')
  const [mobileShowThread, setMobileShowThread] = useState(Boolean(initialThreadId))
  const [draft, setDraft] = useState('')

  const sortedThreads = [...threads].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const activeThread = sortedThreads.find((t) => t.id === (selectedId || initialThreadId)) ?? sortedThreads[0] ?? null
  const activeThreadId = activeThread?.id ?? ''
  const activeUnread = activeThread
    ? mode === 'tenant' ? activeThread.unreadForTenant : activeThread.unreadForOwner
    : 0

  useEffect(() => {
    if (activeThreadId && activeUnread > 0) {
      markThreadRead(activeThreadId, mode)
    }
  }, [activeThreadId, activeUnread, mode])

  const handleSend = (event: FormEvent) => {
    event.preventDefault()
    if (!activeThread || !draft.trim()) return
    const senderName = mode === 'owner'
      ? (user && (user.role === 'PG Owner' || user.role === 'Host')
        ? getUserDisplayLabel(user)
        : `${resolvePropertyName(activeThread.propertyId)} Manager (Demo)`)
      : (user ? getUserDisplayLabel(user) : 'Guest Tenant')
    sendChatMessage(activeThread.id, mode, senderName, draft)
    setDraft('')
    notify?.('Message sent in this local demo.')
  }

  const handleSimulatedReply = () => {
    if (!activeThread) return
    const propertyName = resolvePropertyName(activeThread.propertyId)
    sendChatMessage(
      activeThread.id,
      'owner',
      `${propertyName} Manager (Demo)`,
      `Thanks for reaching out about ${propertyName}! This is a simulated owner reply — rooms are available for a walkthrough this week in the demo.`,
    )
    notify?.('Simulated owner reply added.')
  }

  if (sortedThreads.length === 0) {
    return (
      <div className="messages-empty-box">
        <MessageSquare size={26} aria-hidden="true" />
        <h3>No conversations yet</h3>
        <p className="muted">
          {mode === 'owner'
            ? 'Tenant messages started from PG details pages will appear here.'
            : 'Open any PG details page and click "Chat with owner" to start a thread.'}
        </p>
        {mode === 'tenant' && (
          <Link className="btn btn-primary" to="/explore">
            Explore PGs <ArrowRight size={15} />
          </Link>
        )}
      </div>
    )
  }

  return (
    <div className={`messages-shell ${mobileShowThread ? 'show-thread' : 'show-list'}`}>
      <aside className="messages-thread-list" aria-label="Message threads">
        {sortedThreads.map((thread) => {
          const unread = mode === 'tenant' ? thread.unreadForTenant : thread.unreadForOwner
          const lastMsg = thread.messages[thread.messages.length - 1]
          const isActive = activeThread?.id === thread.id
          return (
            <button
              type="button"
              key={thread.id}
              className={`thread-item ${isActive ? 'active' : ''}`}
              onClick={() => {
                setSelectedId(thread.id)
                setMobileShowThread(true)
              }}
            >
              <div className="thread-item-top">
                <strong>{resolvePropertyName(thread.propertyId)}</strong>
                {unread > 0 && <span className="thread-unread-badge">{unread}</span>}
              </div>
              <small className="thread-meta">
                {mode === 'owner' ? `Tenant: ${thread.tenantName}` : 'Demo Property Manager'}
              </small>
              <p className="thread-preview">
                {lastMsg ? lastMsg.text : 'No messages yet — say hello!'}
              </p>
            </button>
          )
        })}
      </aside>

      <section className="messages-pane" aria-label="Active conversation">
        {activeThread && (
          <>
            <div className="messages-pane-head">
              <button
                type="button"
                className="messages-mobile-back"
                aria-label="Back to threads"
                onClick={() => setMobileShowThread(false)}
              >
                <ArrowLeft size={16} /> Back
              </button>
              <div className="messages-pane-title">
                <h3>{resolvePropertyName(activeThread.propertyId)}</h3>
                <small>
                  {mode === 'owner' ? `Chat with ${activeThread.tenantName}` : 'Direct owner chat · local demo'}
                </small>
              </div>
              <Link className="btn btn-outline messages-view-pg" to={`/pg/${activeThread.propertyId}`}>
                View PG
              </Link>
            </div>

            <div className="messages-log">
              {activeThread.messages.length === 0 ? (
                <p className="messages-log-empty">Start the conversation by asking about availability, food timings, or visiting hours.</p>
              ) : (
                activeThread.messages.map((message) => {
                  const mine = message.sender === mode
                  return (
                    <div key={message.id} className={`chat-bubble ${mine ? 'mine' : 'theirs'}`}>
                      <div className="chat-bubble-meta">
                        <strong>{message.senderName}</strong>
                        <span>{new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <p>{message.text}</p>
                    </div>
                  )
                })
              )}
            </div>

            <div className="messages-composer-wrap">
              {mode === 'tenant' && (
                <button type="button" className="simulate-reply-btn" onClick={handleSimulatedReply}>
                  Send simulated owner reply (Demo)
                </button>
              )}
              <form className="messages-composer" onSubmit={handleSend}>
                <input
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder={mode === 'owner' ? 'Reply to tenant...' : 'Write a message to the owner...'}
                  aria-label="Message text"
                />
                <button type="submit" className="btn btn-primary" disabled={!draft.trim()}>
                  <Send size={15} aria-hidden="true" /> Send
                </button>
              </form>
            </div>
          </>
        )}
      </section>
    </div>
  )
}

export default function MessagesPage({ notify }: { notify: (message: string) => void }) {
  const [searchParams] = useSearchParams()
  const user = useDemoUser()
  const threads = useChatThreads()
  const propertyParam = searchParams.get('property') || ''
  const threadParam = searchParams.get('thread') || ''
  const tenantId = user?.id || 'guest-tenant'
  const tenantName = user ? getUserDisplayLabel(user) : 'Guest Tenant'
  const validProperty = propertyParam ? Boolean(resolvePropertyById(propertyParam)) : false
  const matchingThread = validProperty
    ? threads.find((thread) => thread.propertyId === propertyParam && thread.tenantId === tenantId)
    : undefined

  useEffect(() => {
    if (!validProperty || matchingThread) return
    getOrCreateThread(propertyParam, tenantId, tenantName)
  }, [validProperty, matchingThread, propertyParam, tenantId, tenantName])

  const initialThreadId = threadParam || matchingThread?.id || undefined

  return (
    <>
      <Header />
      <main className="account-page messages-page">
        <div className="account-page-head">
          <div>
            <p className="eyebrow">DIRECT CHAT</p>
            <h1>Messages</h1>
            <p className="section-subtitle">Direct tenant–owner conversations stored locally in this browser demo.</p>
          </div>
        </div>
        <MessagesInbox mode="tenant" initialThreadId={initialThreadId} notify={notify} />
      </main>
      <Footer />
    </>
  )
}
