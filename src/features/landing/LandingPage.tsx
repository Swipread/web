import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { BrandSymbol } from '../../ui/layout/BrandSymbol'
import { Button } from '../../ui/controls/Button'
import { TopicPicker } from '../../ui/topics/TopicPicker'
import { demoTextCard } from './demoFeed'
import { LandingDemo } from './LandingDemo'
import { copy, faq } from './landingCopy'
import styles from './LandingPage.module.css'

/** Topics shown in the « Comment ça marche » picker: a sample, with the slugs that carry their colours. */
const DEMO_TOPICS = [
  { id: 1, slug: 'culture', label: 'Culture' },
  { id: 2, slug: 'sciences', label: 'Sciences' },
  { id: 3, slug: 'environnement', label: 'Environnement' },
  { id: 4, slug: 'economie', label: 'Économie' },
  { id: 5, slug: 'sport', label: 'Sport' },
  { id: 6, slug: 'tech', label: 'Tech' },
]

const TITLE = 'Swipread : des articles qui vous ressemblent'

function Actions() {
  return (
    <div className={styles.actions}>
      <Link to="/inscription" className={styles.cta}>
        Créer un compte
      </Link>
      <p className={styles.already}>
        Déjà inscrit ? <Link to="/connexion">Se connecter</Link>
      </p>
    </div>
  )
}

/** One idea: its words on one side, a piece of the app on the other (stacked on a phone). */
function Feature({
  id,
  title,
  lead,
  children,
  visual,
  tone = 'plain',
  flip = false,
}: {
  id: string
  title: string
  lead: string
  children?: ReactNode
  visual: ReactNode
  tone?: 'plain' | 'subtle'
  /** Words on the right on a wide screen. */
  flip?: boolean
}) {
  return (
    <section className={[styles.feature, tone === 'subtle' && styles.subtle, flip && styles.flip].filter(Boolean).join(' ')} aria-labelledby={id}>
      <div className={styles.featureInner}>
        <div className={styles.featureText}>
          <h2 id={id} className={styles.headline}>
            {title}
          </h2>
          <p className={styles.lead}>{lead}</p>
          {children}
        </div>
        <div className={styles.visual}>{visual}</div>
      </div>
    </section>
  )
}

function TopicsVisual() {
  const [selected, setSelected] = useState<ReadonlySet<number>>(() => new Set([1, 2, 3]))
  const toggle = (id: number) =>
    setSelected((current) => {
      const next = new Set(current)
      if (!next.delete(id)) next.add(id)
      return next
    })
  return (
    <div className={styles.picker}>
      <TopicPicker topics={DEMO_TOPICS} selectedIds={selected} onToggle={toggle} />
    </div>
  )
}

/** The profile's own words on deleting an account, shown as it appears there; nothing here can be pressed. */
function DeletionVisual() {
  return (
    <figure className={styles.deletion}>
      {/* inert: shown, but neither focusable nor read as a control. */}
      <div className={styles.deletionPanel} inert>
        <p className={styles.deletionTitle}>Zone sensible</p>
        <p className={styles.deletionHint}>
          Votre compte, vos centres d'intérêt, vos articles sauvegardés, vos j'aime et votre historique seront
          définitivement effacés. Une confirmation vous sera demandée.
        </p>
        <div>
          <Button variant="danger">
            Supprimer mon compte
          </Button>
        </div>
      </div>
      <figcaption className={styles.caption}>Dans votre profil, à tout moment.</figcaption>
    </figure>
  )
}

function LandingFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <div className={styles.footerBrand}>
          <span className={styles.brand}>
            <BrandSymbol size={28} />
            Swipread
          </span>
          <p>{copy.footer.line}</p>
        </div>
        <nav aria-label="Liens du pied de page">
          <ul className={styles.footerLinks}>
            <li>
              <Link to="/inscription">Créer un compte</Link>
            </li>
            <li>
              <Link to="/connexion">Se connecter</Link>
            </li>
            <li>
              <a href="#questions">Questions fréquentes</a>
            </li>
            <li>
              <Link to="/mentions-legales">Mentions légales</Link>
            </li>
          </ul>
        </nav>
      </div>
      <p className={styles.copyright}>© 2026 Swipread</p>
    </footer>
  )
}

/**
 * What a visitor sees on `/`: what Swipread is, shown through the app itself on invented articles, then signing up
 * or signing in. One idea per section, as on a product page.
 */
export function LandingPage() {
  useEffect(() => {
    const previous = document.title
    document.title = TITLE
    return () => {
      document.title = previous
    }
  }, [])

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
      <main>
        <section className={styles.hero} aria-labelledby="landing-title">
          <h1 id="landing-title" className={styles.display}>
            {copy.hero.title}
          </h1>
          <p className={styles.lead}>{copy.hero.lead}</p>
          <Actions />
        </section>
        <LandingDemo className={styles.band} label="Aperçu du fil, avec des articles inventés" />

        <Feature id="landing-how" title={copy.how.title} lead={copy.how.lead} visual={<TopicsVisual />} tone="subtle">
          <ul className={styles.points}>
            {copy.how.points.map((point) => (
              <li key={point.title}>
                <strong>{point.title}</strong> {point.text}
              </li>
            ))}
          </ul>
        </Feature>

        <Feature
          id="landing-publishers"
          title={copy.publishers.title}
          lead={copy.publishers.lead}
          flip
          visual={
            <LandingDemo
              cards={[demoTextCard]}
              className={styles.single}
              label="Un article tel que le fil le présente, inventé pour l'exemple"
            />
          }
        />

        <Feature
          id="landing-privacy"
          title={copy.privacy.title}
          lead={copy.privacy.lead}
          visual={<DeletionVisual />}
          tone="subtle"
        >
          <ul className={styles.notes}>
            {copy.privacy.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </Feature>

        <section id="questions" className={styles.faq} aria-labelledby="landing-faq">
          <h2 id="landing-faq" className={styles.faqTitle}>
            {copy.faq.title}
          </h2>
          <div className={styles.questions}>
            {faq.map((item) => (
              <details key={item.question} className={styles.question}>
                <summary>{item.question}</summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className={styles.end} aria-labelledby="landing-end">
          <h2 id="landing-end" className={styles.display}>
            {copy.end.title}
          </h2>
          <Actions />
        </section>
      </main>
      <LandingFooter />
    </div>
  )
}
