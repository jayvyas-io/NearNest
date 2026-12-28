import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Bookmark, CircleUserRound, HousePlus, LayoutDashboard, MapPin, Menu, UserRound, X } from 'lucide-react'
import { logoutDemoUser, useDemoUser } from '../services'

export function Header({ host = false, minimal = false }: {host?: boolean; minimal?:boolean}) {
  const [open, setOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const location = useLocation()
  const dropdownRef = useRef<HTMLDivElement>(null)
  const mainNavRef = useRef<HTMLElement>(null)
  const mainNavItems = useRef<Record<string, HTMLAnchorElement | null>>({})
  const [navIndicator, setNavIndicator] = useState({ left: 0, width: 0, visible: false })
  const user = useDemoUser()
  const isHostUser = user?.role === 'Host' || user?.role === 'PG Owner'
  const routeKey = `${location.pathname}${location.search}${location.hash}`
  const [prevRoute, setPrevRoute] = useState(routeKey)
  const activeNavItem = location.pathname === '/'
    ? location.hash === '#why-nearnest' ? 'how' : location.hash ? '' : 'home'
    : location.pathname === '/about' ? 'about'
      : ['/explore', '/pg/', '/account/saved'].some(path => location.pathname.startsWith(path)) ? 'explore' : ''

  useLayoutEffect(() => {
    const updateIndicator = () => {
      const activeLink = mainNavItems.current[activeNavItem]
      if (!activeLink) {
        setNavIndicator(current => current.visible ? { ...current, visible: false } : current)
        return
      }
      setNavIndicator({
        left: activeLink.offsetLeft,
        width: activeLink.offsetWidth,
        visible: true,
      })
    }

    updateIndicator()
    window.addEventListener('resize', updateIndicator)
    const observer = mainNavRef.current && typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(updateIndicator)
      : null
    if (mainNavRef.current) observer?.observe(mainNavRef.current)

    let cancelled = false
    document.fonts?.ready.then(() => {
      if (!cancelled) updateIndicator()
    })

    return () => {
      cancelled = true
      window.removeEventListener('resize', updateIndicator)
      observer?.disconnect()
    }
  }, [activeNavItem])

  // Close menus cleanly when route/hash changes
  if (prevRoute !== routeKey) {
    setPrevRoute(routeKey)
    if (open) setOpen(false)
    if (profileOpen) setProfileOpen(false)
  }

  // Lock background scroll when full-screen mobile drawer is open
  useEffect(() => {
    if (!open) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  // Close desktop profile dropdown on outside click or Escape
  useEffect(() => {
    if (!profileOpen) return
    const onPointerDown = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setProfileOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setProfileOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [profileOpen])

  const closeDrawer = () => setOpen(false)

  return <>
    <header className="topbar">
      <div className="nav-wrap">
        <Link to="/" className="brand" onClick={closeDrawer}>
          <span className="brand-mark"><MapPin size={18} strokeWidth={2}/></span>
          <span>NearNest</span>
          {host && <small>Host</small>}
        </Link>

        {!minimal && !host && (
          <nav className="main-nav" aria-label="Primary navigation" ref={mainNavRef}>
            <Link to="/" className={activeNavItem === 'home' ? 'active' : undefined} ref={node => { mainNavItems.current.home = node }} aria-current={activeNavItem === 'home' ? 'page' : undefined}>Home</Link>
            <Link to="/explore" className={activeNavItem === 'explore' ? 'active' : undefined} ref={node => { mainNavItems.current.explore = node }} aria-current={activeNavItem === 'explore' ? 'page' : undefined}>Explore PGs</Link>
            <Link to="/#why-nearnest" ref={node => { mainNavItems.current.how = node }} className={activeNavItem === 'how' ? 'active' : undefined} aria-current={activeNavItem === 'how' ? 'location' : undefined}>How it works</Link>
            <Link to="/about" ref={node => { mainNavItems.current.about = node }} className={activeNavItem === 'about' ? 'active' : undefined} aria-current={activeNavItem === 'about' ? 'page' : undefined}>About us</Link>
            <span className="main-nav-indicator" aria-hidden="true" style={{ width: `${navIndicator.width}px`, transform: `translate3d(${navIndicator.left}px, 0, 0)`, opacity: navIndicator.visible ? 1 : 0 }}/>
          </nav>
        )}

        <div className="nav-actions" ref={dropdownRef}>
          {minimal ? (
            <Link className="nav-back-link" to="/explore">
              <span className="nav-back-full">Back to Explore PGs</span>
              <span className="nav-back-short">Explore PGs</span>
            </Link>
          ) : (
            <>
              {!host && (
                <NavLink className="host-header-link" to={isHostUser ? '/host/dashboard' : '/become-a-host'}>
                  <HousePlus size={15} strokeWidth={1.9} aria-hidden="true"/>
                  <span>{isHostUser ? 'Host Dashboard' : 'Become a Host'}</span>
                </NavLink>
              )}
              {(host || !user) && (
                <Link className="nav-login" to={host ? '/' : '/auth/login'}>
                  {host ? 'Switch to Tenant view' : 'Login / Sign up'}
                </Link>
              )}
              <button
                type="button"
                className="profile-button"
                aria-label="User profile menu"
                aria-expanded={profileOpen}
                onClick={() => setProfileOpen((v) => !v)}
              >
                {host ? (
                  <>
                    <UserRound size={16}/>
                    <span>{user?.fullName || user?.email || 'Host demo'}</span>
                  </>
                ) : user ? (
                  <>
                    <Menu size={17}/>
                    <UserRound size={17}/>
                    <span>{user.fullName || user.email.split('@')[0]}</span>
                  </>
                ) : (
                  <>
                    <Menu size={17}/>
                    <CircleUserRound size={24}/>
                  </>
                )}
              </button>
              <button
                type="button"
                className="menu-button"
                aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={open}
                onClick={() => setOpen((v) => !v)}
              >
                {open ? <X size={22}/> : <Menu size={22}/>}
              </button>
              {profileOpen && (
                <div className="profile-dropdown" role="menu">
                  {user && (
                    <div className="profile-dropdown-user">
                      <strong>{user.fullName || user.email}</strong>
                      <small>{user.role} demo session</small>
                    </div>
                  )}
                  <Link to="/account/saved" role="menuitem" onClick={() => setProfileOpen(false)}>Wishlist</Link>
                  {host ? (
                    <>
                      <Link to="/host/onboarding" role="menuitem" onClick={() => setProfileOpen(false)}>List another PG</Link>
                      <Link to="/" role="menuitem" onClick={() => setProfileOpen(false)}>Switch to Tenant view</Link>
                    </>
                  ) : (
                    <>
                      <Link to="/host/dashboard" role="menuitem" onClick={() => setProfileOpen(false)}>Owner dashboard</Link>
                      <Link to="/become-a-host" role="menuitem" onClick={() => setProfileOpen(false)}>Become a Host</Link>
                    </>
                  )}
                  {user ? (
                    <button
                      type="button"
                      role="menuitem"
                      className="profile-dropdown-btn"
                      onClick={() => {
                        logoutDemoUser()
                        setProfileOpen(false)
                      }}
                    >
                      Sign out
                    </button>
                  ) : (
                    <Link to="/auth/login" role="menuitem" onClick={() => setProfileOpen(false)}>Login / Sign up</Link>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </header>

    {!minimal && open && (
      <div className="mobile-drawer-backdrop" onClick={closeDrawer} role="presentation">
        <nav
          className="mobile-drawer"
          aria-label="Mobile navigation"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="mobile-drawer-head">
            <Link to="/" className="brand" onClick={closeDrawer}>
              <span className="brand-mark"><MapPin size={18} strokeWidth={2}/></span>
              <span>NearNest</span>
              {host && <small>Host</small>}
            </Link>
            <button type="button" className="menu-button" aria-label="Close navigation menu" onClick={closeDrawer}>
              <X size={22}/>
            </button>
          </div>

          <div className="mobile-drawer-links">
            {host ? (
              <>
                <Link to="/host/dashboard" onClick={closeDrawer}><LayoutDashboard size={18}/> Overview</Link>
                <a href="#listings" onClick={closeDrawer}><HousePlus size={18}/> My PG listings</a>
                <a href="#enquiries" onClick={closeDrawer}><CircleUserRound size={18}/> Tenant enquiries</a>
                <Link to="/host/onboarding" onClick={closeDrawer}><HousePlus size={18}/> List another PG</Link>
                <Link to="/account/saved" onClick={closeDrawer}><Bookmark size={18}/> Saved PGs</Link>
              </>
            ) : (
              <>
                <NavLink to="/" end onClick={closeDrawer}>Home</NavLink>
                <NavLink to="/explore" onClick={closeDrawer}>Explore PGs</NavLink>
                <NavLink to="/account/saved" onClick={closeDrawer}>Saved PGs</NavLink>
                <Link to="/#why-nearnest" onClick={closeDrawer}>How it works</Link>
                <Link to="/about" onClick={closeDrawer}>About us</Link>
                <Link to="/host/dashboard" onClick={closeDrawer}>Owner dashboard</Link>
              </>
            )}
          </div>

          <div className="mobile-drawer-footer">
            {host ? (
              <>
                {user && (
                  <div className="mobile-user-box">
                    <div className="mobile-user-meta">
                      <strong>{user.fullName || user.email}</strong>
                      <small>{user.role} demo session</small>
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline full"
                      onClick={() => {
                        logoutDemoUser()
                        closeDrawer()
                      }}
                    >
                      Sign out
                    </button>
                  </div>
                )}
                <Link className="btn btn-primary full" to="/" onClick={closeDrawer}>
                  Switch to Tenant view
                </Link>
              </>
            ) : (
              <>
                <Link className="mobile-host-cta" to="/become-a-host" onClick={closeDrawer}>
                  <HousePlus size={17} strokeWidth={1.9} aria-hidden="true"/>
                  <span>Become a Host</span>
                </Link>
                {user ? (
                  <div className="mobile-user-box">
                    <div className="mobile-user-meta">
                      <strong>{user.fullName || user.email}</strong>
                      <small>{user.role} demo session</small>
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline full"
                      onClick={() => {
                        logoutDemoUser()
                        closeDrawer()
                      }}
                    >
                      Sign out
                    </button>
                  </div>
                ) : (
                  <div className="mobile-auth-grid">
                    <Link className="btn btn-outline" to="/auth/login" onClick={closeDrawer}>Login</Link>
                    <Link className="btn btn-primary" to="/auth/register" onClick={closeDrawer}>Sign up</Link>
                  </div>
                )}
              </>
            )}
          </div>
        </nav>
      </div>
    )}
  </>
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <Link to="/" className="brand">
            <span className="brand-mark"><MapPin size={18} fill="currentColor"/></span>
            <span>NearNest</span>
          </Link>
          <p>Find a place that feels like yours.</p>
        </div>
        <div className="footer-links">
          <Link to="/explore">Explore PGs</Link>
          <Link to="/become-a-host">Become a Host</Link>
          <Link to="/about">About us</Link>
          <Link to="/owner">Owner dashboard</Link>
          <Link to="/account/saved">Wishlist</Link>
          <Link to="/auth/login">Login / Sign up</Link>
        </div>
        <small>Demo listings for preview purposes.</small>
      </div>
    </footer>
  )
}
