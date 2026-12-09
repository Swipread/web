import { Link } from 'react-router'
import { BrandSymbol } from '../../ui/BrandSymbol'
import styles from './LandingPage.module.css'

/**
 * What a visitor sees on `/`: what Swipread is, then signing in or creating an account.
 * Skeleton for now; the sections and their composition come next.
 */
export function LandingPage() {
  return (
    <div className={styles.page}>
      <header className={styles.bar}>
        <span className={styles.brand}>
          <BrandSymbol size={28} />
          Swipread
        </span>
        <Link to="/connexion" className={styles.signIn}>
          Se connecter
        </Link>
      </header>
      <main className={styles.main}>
        <h1 className={styles.title}>Des articles qui vous ressemblent, un défilement à la fois.</h1>
        <Link to="/inscription" className={styles.cta}>
          Créer un compte
        </Link>
      </main>
    </div>
  )
}
