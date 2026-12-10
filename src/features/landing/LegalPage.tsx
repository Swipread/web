import { useEffect } from 'react'
import { Link } from 'react-router'
import { BrandSymbol } from '../../ui/layout/BrandSymbol'
import { copy } from './landingCopy'
import styles from './LegalPage.module.css'

/** Who publishes Swipread, who hosts it, and what it does with personal data. Open to everyone. */
export function LegalPage() {
  useEffect(() => {
    const previous = document.title
    document.title = 'Mentions légales · Swipread'
    return () => {
      document.title = previous
    }
  }, [])

  return (
    <div className={styles.page}>
      <header className={styles.bar}>
        <Link to="/" className={styles.brand} aria-label="Swipread, accueil">
          <BrandSymbol size={28} />
          Swipread
        </Link>
      </header>
      <main className={styles.main}>
        <h1 className={styles.title}>Mentions légales</h1>

        <section aria-labelledby="legal-editor">
          <h2 id="legal-editor">Éditeur</h2>
          <p>
            Swipread est édité par l'équipe Swipread. L'équipe est aussi responsable
            de la publication.
          </p>
          <p>
            Contact : <a href="mailto:contact@swipread.euromov.fr">contact@swipread.euromov.fr</a>
          </p>
        </section>

        <section aria-labelledby="legal-host">
          <h2 id="legal-host">Hébergement</h2>
          <p>OVH SAS, 2 rue Kellermann, 59100 Roubaix, France.</p>
        </section>

        <section aria-labelledby="legal-content">
          <h2 id="legal-content">Contenus</h2>
          <p>
            Les titres, résumés et images des articles appartiennent à leurs éditeurs. Swipread les reprend sans les
            réécrire et renvoie vers leur site pour la lecture complète.
          </p>
        </section>

        <section aria-labelledby="legal-data">
          <h2 id="legal-data">Données personnelles</h2>
          <p>{copy.privacy.lead}</p>
          <ul>
            {copy.privacy.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </section>

        <p className={styles.back}>
          <Link to="/">Retour à l'accueil</Link>
        </p>
      </main>
    </div>
  )
}
