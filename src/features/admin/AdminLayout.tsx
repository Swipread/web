import { NavLink, Outlet } from 'react-router'
import styles from './AdminLayout.module.css'

const pages = [
  { to: '/admin', label: 'Tableau de bord', end: true },
  { to: '/admin/sources', label: 'Sources' },
  { to: '/admin/themes', label: 'Thèmes' },
]

/**
 * The tab bar has a single « Admin » entry: this column switches between the admin pages. On desktop it sits on the
 * left of the page; on phones it becomes a row above the page title.
 */
export function AdminLayout() {
  const linkClass = ({ isActive }: { isActive: boolean }) => [styles.link, isActive && styles.current].filter(Boolean).join(' ')

  return (
    <div className={styles.layout}>
      <nav aria-labelledby="admin-nav-title" className={styles.nav}>
        <p id="admin-nav-title" className={styles.title}>
          Administration
        </p>
        <ul className={styles.links}>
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
