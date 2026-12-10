import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { getErrorMessage } from '../../../api/problem'
import type { Schema } from '../../../api/types'
import { formatCount, formatRelativeDate } from '../../../lib/format'
import { ErrorState } from '../../../ui/feedback/ErrorState'
import { LoadingState } from '../../../ui/feedback/LoadingState'
import { PageHeader } from '../../../ui/layout/PageHeader'
import { ReadingChart } from './ReadingChart'
import { useAdminStats, useAdminStatus } from './useDashboard'
import styles from './DashboardPage.module.css'

type Stats = Schema<'AdminStatsResponse'>
type Status = Schema<'AdminStatusResponse'>
type Period = 'last7Days' | 'last30Days'

const NBSP = '\u00a0'
const percent = new Intl.NumberFormat('fr', { style: 'percent', maximumFractionDigits: 0 })

/** "42 %" with a full non-breaking space (Schibsted Grotesk draws the narrow one almost without width). */
function formatShare(part: number | undefined, whole: number | undefined) {
  if (!whole) return '–'
  return percent.format((part ?? 0) / whole).replace(/\s/g, NBSP)
}

const count = (value: number | undefined) => formatCount(value).replace(/\s/g, NBSP)

function plural(value: number, one: string, many: string) {
  return `${count(value)}${NBSP}${value > 1 ? many : one}`
}

function lowerFirst(text: string | null) {
  return text ? text.charAt(0).toLowerCase() + text.slice(1) : null
}

type Issue = { text: string; link?: { to: string; label: string } }

/** What needs the administrator's attention; an empty list means everything runs. */
function issuesOf(status: Status): Issue[] {
  const issues: Issue[] = []
  const failing = status.ingestion?.failingSources ?? 0
  const withoutTopics = status.ingestion?.sourcesWithoutTopics ?? 0
  const failedMails = status.mail?.failedLast7Days ?? 0
  if (failing)
    issues.push({
      text: `${plural(failing, 'source', 'sources')} en échec de lecture`,
      link: { to: '/admin/sources', label: 'Voir les sources' },
    })
  if (withoutTopics)
    issues.push({
      text: `${plural(withoutTopics, 'source active', 'sources actives')} sans thème, donc non lue${withoutTopics > 1 ? 's' : ''}`,
      link: { to: '/admin/sources', label: 'Voir les sources' },
    })
  // The fallback feed serves readers when the recommendation service is down: all of it means the service is not answering.
  const day = status.feedLast24Hours
  if (day?.shown && !day.fromRecommendations)
    issues.push({ text: `Aucun article du fil n'est venu des recommandations en 24${NBSP}h` })
  if (failedMails) issues.push({ text: `${plural(failedMails, 'mail abandonné', 'mails abandonnés')} en 7${NBSP}jours` })
  return issues
}

export function DashboardPage() {
  const stats = useAdminStats()
  const status = useAdminStatus()
  const [period, setPeriod] = useState<Period>('last7Days')
  const updated = lowerFirst(formatRelativeDate(stats.data?.generatedAt))

  let body: ReactNode
  if (stats.isPending || status.isPending) {
    body = <LoadingState label="Chargement du tableau de bord…" />
  } else if (stats.isError || status.isError) {
    body = (
      <ErrorState
        message={getErrorMessage(stats.error ?? status.error)}
        onRetry={() => {
          if (stats.isError) void stats.refetch()
          if (status.isError) void status.refetch()
        }}
        retrying={stats.isRefetching || status.isRefetching}
      />
    )
  } else {
    body = <Dashboard stats={stats.data} status={status.data} period={period} onPeriod={setPeriod} />
  }

  return (
    <>
      <PageHeader
        title="Tableau de bord"
        subtitle={`Lecteurs hors administrateurs${updated ? ` · mis à jour ${updated}` : ''}`}
      />
      {body}
    </>
  )
}

type DashboardProps = { stats: Stats; status: Status; period: Period; onPeriod: (period: Period) => void }

function PeriodSwitch({ period, onPeriod }: Pick<DashboardProps, 'period' | 'onPeriod'>) {
  return (
    <div className={styles.period} role="group" aria-label="Période">
      {(
        [
          ['last7Days', '7 derniers jours'],
          ['last30Days', '30 derniers jours'],
        ] as const
      ).map(([value, label]) => (
        <button
          key={value}
          type="button"
          className={styles.periodButton}
          aria-pressed={period === value}
          onClick={() => onPeriod(value)}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

/** The figures of a period, named once so every layout says the same thing. */
function figuresOf(stats: Stats, period: Period) {
  const p = stats[period] ?? {}
  return {
    readers: [
      { label: 'Lecteurs inscrits', value: count(stats.readers?.total), note: `dont ${count(stats.readers?.unverified)} non vérifiés` },
      { label: 'Nouveaux lecteurs', value: count(p.newReaders) },
      { label: 'Lecteurs actifs', value: count(p.activeReaders), note: 'au moins un article vu' },
    ],
    reading: [
      { label: 'Articles vus', value: count(p.viewed) },
      { label: 'Ouverts', value: count(p.opened), note: `${formatShare(p.opened, p.viewed)} des articles vus` },
      { label: 'Lus en entier', value: count(p.read), note: `${formatShare(p.read, p.opened)} des articles ouverts` },
    ],
    reactions: [
      { label: 'Aimés', value: count(p.liked) },
      { label: 'Sauvegardés', value: count(p.saved) },
      { label: 'Partagés', value: count(p.shared) },
      { label: 'Pas intéressé', value: count(p.hidden) },
    ],
  }
}

function healthOf(status: Status) {
  const ingestion = status.ingestion ?? {}
  const mail = status.mail ?? {}
  const day = status.feedLast24Hours ?? {}
  const week = status.feedLast7Days ?? {}
  return [
    {
      title: 'Ingestion',
      rows: [
        { label: 'Sources actives', value: count(ingestion.activeSources) },
        { label: 'En échec de lecture', value: count(ingestion.failingSources), alert: !!ingestion.failingSources },
        { label: 'Sans thème', value: count(ingestion.sourcesWithoutTopics), alert: !!ingestion.sourcesWithoutTopics },
        { label: 'Dernière lecture', value: formatRelativeDate(ingestion.lastReadAt) ?? 'Jamais' },
        { label: 'Articles ajoutés en 24 h', value: count(ingestion.articlesLast24Hours) },
      ],
    },
    {
      title: 'Recommandations',
      rows: [
        { label: 'Articles montrés en 24 h', value: count(day.shown) },
        { label: 'Recommandés en 24 h', value: formatShare(day.fromRecommendations, day.shown) },
        { label: 'Recommandés en 7 jours', value: formatShare(week.fromRecommendations, week.shown) },
      ],
    },
    {
      title: 'Mails',
      rows: [
        {
          label: 'En attente',
          value: count(mail.pending),
          note: mail.oldestPendingAt ? `le plus ancien ${lowerFirst(formatRelativeDate(mail.oldestPendingAt))}` : undefined,
        },
        { label: 'Abandonnés en 7 jours', value: count(mail.failedLast7Days), alert: !!mail.failedLast7Days },
      ],
    },
  ]
}

type Row = { label: string; value: string; note?: string; alert?: boolean }

function Rows({ rows }: { rows: Row[] }) {
  return (
    <dl className={styles.rows}>
      {rows.map((row) => (
        <div key={row.label} className={styles.row}>
          <dt>
            {row.label}
            {row.note && <span className={styles.note}>{row.note}</span>}
          </dt>
          <dd className={row.alert ? styles.alert : undefined}>{row.value}</dd>
        </div>
      ))}
    </dl>
  )
}

function Section({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={[styles.section, className].filter(Boolean).join(' ')} aria-label={title}>
      <h2 className={styles.sectionTitle}>{title}</h2>
      {children}
    </section>
  )
}

function Issues({ status }: { status: Status }) {
  const issues = issuesOf(status)
  if (!issues.length) {
    return (
      <p className={styles.allGood}>
        <span className={styles.okMark} aria-hidden="true" />
        Tout fonctionne
      </p>
    )
  }
  return (
    <ul className={styles.issues}>
      {issues.map((issue) => (
        <li key={issue.text}>
          <span className={styles.alert}>{issue.text}</span>
          {issue.link && (
            <Link to={issue.link.to} className={styles.link}>
              {issue.link.label}
            </Link>
          )}
        </li>
      ))}
    </ul>
  )
}

/** Large figures, each under its label with its note below. */
function Figures({ items }: { items: Row[] }) {
  return (
    <dl className={styles.figures}>
      {items.map((item) => (
        <div key={item.label} className={styles.figure}>
          <dt>{item.label}</dt>
          <dd className={styles.figureValue}>{item.value}</dd>
          {item.note && <dd className={styles.note}>{item.note}</dd>}
        </div>
      ))}
    </dl>
  )
}

/**
 * Health first (what needs attention, with the way to fix it), then the reading figures and curve beside the readers
 * and reactions, then the health in detail.
 */
function Dashboard({ stats, status, period, onPeriod }: DashboardProps) {
  const figures = figuresOf(stats, period)
  return (
    <div className={styles.stack}>
      <Issues status={status} />
      <PeriodSwitch period={period} onPeriod={onPeriod} />
      <div className={styles.split}>
        <div className={styles.stack}>
          <Section title="Lecture">
            <Figures items={figures.reading} />
          </Section>
          <Section title="Ouverts et lus par jour, 30 derniers jours">
            <ReadingChart days={stats.daily ?? []} />
          </Section>
        </div>
        <div className={styles.stack}>
          <Section title="Lecteurs">
            <Rows rows={figures.readers} />
          </Section>
          <Section title="Réactions">
            <Rows rows={figures.reactions} />
          </Section>
        </div>
      </div>
      <div className={styles.threeCols}>
        {healthOf(status).map((block) => (
          <Section key={block.title} title={block.title}>
            <Rows rows={block.rows} />
          </Section>
        ))}
      </div>
    </div>
  )
}
