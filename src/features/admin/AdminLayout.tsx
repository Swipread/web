import { useEffect, useRef } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import styles from './AdminLayout.module.css'

const pages = [
  { to: '/admin', label: 'Tableau de bord', end: true },
  { to: '/admin/sources', label: 'Sources' },
  { to: '/admin/themes', label: 'Thèmes' },
  { to: '/admin/lecteurs', label: 'Lecteurs' },
]

/**
 * The tab bar has a single « Admin » entry: this column switches between the admin pages. On desktop it sits on the
 * left of the page; on phones it becomes a row above the page title.
 */
export function AdminLayout() {
  const linkClass = ({ isActive }: { isActive: boolean }) => [styles.link, isActive && styles.current].filter(Boolean).join(' ')
  const linksRef = useRef<HTMLUListElement>(null)
  const { pathname } = useLocation()

  // Phones: the row of pills scrolls sideways; bring the current page's pill into view (the last ones start hidden).
  useEffect(() => {
    const row = linksRef.current
    const current = row?.querySelector<HTMLElement>('[aria-current="page"]')
    if (!row || !current || row.scrollWidth <= row.clientWidth) return
    const rowBox = row.getBoundingClientRect()
    const box = current.getBoundingClientRect()
    if (box.right > rowBox.right) row.scrollLeft += box.right - rowBox.right
    else if (box.left < rowBox.left) row.scrollLeft -= rowBox.left - box.left
  }, [pathname])

  return (
    <div className={styles.layout}>
      <nav aria-labelledby="admin-nav-title" className={styles.nav}>
        <p id="admin-nav-title" className={styles.title}>
          Administration
        </p>
        <ul ref={linksRef} className={styles.links}>
          {pages.map((page) => (
            <li key={page.to}>
              <NavLink to={page.to} end={page.end} className={linkClass}>
                {page.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className={styles.content}>
        <Outlet />
      </div>
    </div>
  )
}
