import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, CalendarCheck, CheckCheck, Mail, MessageSquare, Sparkles, Trash2 } from 'lucide-react'
import { Footer, Header } from '../components/SiteShell'
import { clearNotifications, markAllNotificationsRead, markNotificationRead, useNotifications, type AppNotification } from '../services'

function NotificationIcon({ type }: { type: AppNotification['type'] }) {
  if (type === 'booking') return <CalendarCheck size={17} aria-hidden="true" />
  if (type === 'message') return <MessageSquare size={17} aria-hidden="true" />
  if (type === 'availability') return <Sparkles size={17} aria-hidden="true" />
  return <Mail size={17} aria-hidden="true" />
}

export default function NotificationsPage() {
  const notifications = useNotifications()
  const navigate = useNavigate()
  const [filter, setFilter] = useState<'all' | 'unread'>('all')

  const unreadCount = notifications.filter((item) => !item.read).length
  const visible = filter === 'unread' ? notifications.filter((item) => !item.read) : notifications

  const openNotification = (item: AppNotification) => {
    markNotificationRead(item.id)
    navigate(item.link)
  }

  return (
    <>
      <Header />
      <main className="account-page notifications-page">
        <div className="account-page-head">
          <div>
            <p className="eyebrow">UPDATES</p>
            <h1>Notifications</h1>
            <p className="section-subtitle">
              {unreadCount > 0 ? `${unreadCount} unread ${unreadCount === 1 ? 'update' : 'updates'}` : 'All caught up'} · Local browser demo alerts.
            </p>
          </div>
          {notifications.length > 0 && (
            <div className="notifications-actions">
              <button type="button" className="btn btn-outline" disabled={unreadCount === 0} onClick={markAllNotificationsRead}>
                <CheckCheck size={15} aria-hidden="true" /> Mark all read
              </button>
              <button type="button" className="btn btn-outline" onClick={clearNotifications}>
                <Trash2 size={15} aria-hidden="true" /> Clear all
              </button>
            </div>
          )}
        </div>

        <div className="notifications-tabs" role="tablist" aria-label="Filter notifications">
          <button type="button" role="tab" aria-selected={filter === 'all'} className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>
            All ({notifications.length})
          </button>
          <button type="button" role="tab" aria-selected={filter === 'unread'} className={filter === 'unread' ? 'active' : ''} onClick={() => setFilter('unread')}>
            Unread ({unreadCount})
          </button>
        </div>

        {visible.length === 0 ? (
          <div className="empty-state saved-empty">
            <span className="empty-heart"><Bell /></span>
            <h2>{filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}</h2>
            <p>Booking updates, cancellations, visit enquiry responses, and owner replies will appear here.</p>
          </div>
        ) : (
          <div className="notifications-list">
            {visible.map((item) => (
              <button
                type="button"
                key={item.id}
                className={`notification-item ${item.read ? 'read' : 'unread'}`}
                onClick={() => openNotification(item)}
              >
                <span className={`notif-type-icon type-${item.type}`}>
                  <NotificationIcon type={item.type} />
                </span>
                <span className="notif-copy">
                  <strong>{item.title}</strong>
                  <span>{item.message}</span>
                  <small>{new Date(item.createdAt).toLocaleString()}</small>
                </span>
                {!item.read && <span className="notif-unread-dot" aria-label="Unread" />}
              </button>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </>
  )
}
