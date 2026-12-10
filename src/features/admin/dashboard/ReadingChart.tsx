import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { Schema } from '../../../api/types'
import { formatCount } from '../../../lib/format'
import styles from './ReadingChart.module.css'

type Day = Schema<'DailyReading'>

const HEIGHT = 200
const PAD = { top: 12, right: 8, bottom: 28, left: 40 }

const dayLabel = new Intl.DateTimeFormat('fr', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const fullDay = new Intl.DateTimeFormat('fr', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })

// `date` is a calendar day (Europe/Paris) without time: read it as UTC midnight so no time zone shifts it.
const asDate = (day: Day) => new Date(`${day.date}T00:00:00Z`)

/** A rounded top for the axis: 1, 2 or 5 times a power of ten, at least 4 so a quiet month still has a scale. */
function niceMax(value: number) {
  const target = Math.max(4, value)
  const power = 10 ** Math.floor(Math.log10(target))
  const step = [1, 2, 5, 10].find((factor) => factor * power >= target) ?? 10
  return step * power
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return [ref, width] as const
}

/**
 * Articles opened and read completely, per day over the last 30 days: two lines on one axis, a legend with line keys,
 * a crosshair with every value on hover or with the arrow keys, and the same figures as a table on demand.
 */
export function ReadingChart({ days }: { days: Day[] }) {
  const [frameRef, width] = useWidth<HTMLDivElement>()
  const [active, setActive] = useState<number | null>(null)
  const [showTable, setShowTable] = useState(false)
  const tableId = useId()

  const opened = days.map((day) => day.opened ?? 0)
  const read = days.map((day) => day.read ?? 0)
  const top = niceMax(Math.max(0, ...opened, ...read))
  const ticks = [0, top / 2, top]

  const plotWidth = Math.max(0, width - PAD.left - PAD.right)
  const plotHeight = HEIGHT - PAD.top - PAD.bottom
  const x = (index: number) => PAD.left + (days.length > 1 ? (index * plotWidth) / (days.length - 1) : 0)
  const y = (value: number) => PAD.top + plotHeight - (value / top) * plotHeight
  const line = (values: number[]) => values.map((value, index) => `${index ? 'L' : 'M'}${x(index)},${y(value)}`).join('')

  const totalOpened = opened.reduce((sum, value) => sum + value, 0)
  const totalRead = read.reduce((sum, value) => sum + value, 0)
  const last = days.length - 1

  const pick = (event: PointerEvent<SVGRectElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const ratio = (event.clientX - box.left) / box.width
    setActive(Math.min(last, Math.max(0, Math.round(ratio * last))))
  }

  const move = (event: KeyboardEvent<SVGSVGElement>) => {
    const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, Home: -last, End: last }
    const step = steps[event.key]
    if (step === undefined) return
    event.preventDefault()
    setActive((current) => Math.min(last, Math.max(0, (current ?? last) + step)))
  }

  const shown = active
  const tooltipLeft = shown === null ? 0 : Math.min(Math.max(x(shown), 80), width - 80)

  return (
    <figure className={styles.figure}>
      <figcaption className={styles.legend}>
        <span className={styles.key}>
          <span className={`${styles.swatch} ${styles.opened}`} aria-hidden="true" />
          Ouverts
          <span className={styles.keyValue}>{formatCount(totalOpened)}</span>
        </span>
        <span className={styles.key}>
          <span className={`${styles.swatch} ${styles.read}`} aria-hidden="true" />
          Lus en entier
          <span className={styles.keyValue}>{formatCount(totalRead)}</span>
        </span>
      </figcaption>
      <div ref={frameRef} className={styles.frame}>
        {width > 0 && days.length > 0 && (
          <svg
            className={styles.svg}
            width={width}
            height={HEIGHT}
            role="img"
            tabIndex={0}
            aria-label={`Articles ouverts et lus en entier par jour sur 30 jours : ${formatCount(totalOpened)} ouverts, ${formatCount(totalRead)} lus en entier. Flèches gauche et droite pour parcourir les jours.`}
            onKeyDown={move}
            onFocus={() => setActive((current) => current ?? last)}
            onBlur={() => setActive(null)}
          >
            {ticks.map((tick) => (
              <g key={tick}>
                <line className={styles.grid} x1={PAD.left} x2={width - PAD.right} y1={y(tick)} y2={y(tick)} />
                <text className={styles.tick} x={PAD.left - 8} y={y(tick)} dy="0.32em" textAnchor="end">
                  {formatCount(tick)}
                </text>
              </g>
            ))}
            {[0, Math.round(last / 2), last].map((index) => (
              <text
                key={index}
                className={styles.tick}
                x={x(index)}
                y={HEIGHT - 6}
                textAnchor={index === 0 ? 'start' : index === last ? 'end' : 'middle'}
              >
                {index === last ? "Aujourd'hui" : dayLabel.format(asDate(days[index]))}
              </text>
            ))}
            {shown !== null && (
              <line className={styles.crosshair} x1={x(shown)} x2={x(shown)} y1={PAD.top} y2={PAD.top + plotHeight} />
            )}
            <path className={`${styles.line} ${styles.opened}`} d={line(opened)} />
            <path className={`${styles.line} ${styles.read}`} d={line(read)} />
            {(shown === null ? [last] : [shown]).map((index) => (
              <g key={index}>
                <circle className={`${styles.dot} ${styles.opened}`} cx={x(index)} cy={y(opened[index])} r={4} />
                <circle className={`${styles.dot} ${styles.read}`} cx={x(index)} cy={y(read[index])} r={4} />
              </g>
            ))}
            <rect
              className={styles.hit}
              x={PAD.left}
              y={0}
              width={plotWidth}
              height={HEIGHT}
              onPointerMove={pick}
              onPointerDown={pick}
              onPointerLeave={() => setActive(null)}
            />
          </svg>
        )}
        {shown !== null && (
          <div className={styles.tooltip} style={{ left: tooltipLeft }} role="status">
            <p className={styles.tooltipDate}>{fullDay.format(asDate(days[shown]))}</p>
            <p className={styles.tooltipRow}>
              <span className={`${styles.lineKey} ${styles.opened}`} aria-hidden="true" />
              <strong>{formatCount(opened[shown])}</strong> ouverts
            </p>
            <p className={styles.tooltipRow}>
              <span className={`${styles.lineKey} ${styles.read}`} aria-hidden="true" />
              <strong>{formatCount(read[shown])}</strong> lus en entier
            </p>
          </div>
        )}
      </div>
      <button
        type="button"
        className={styles.tableToggle}
        aria-expanded={showTable}
        aria-controls={tableId}
        onClick={() => setShowTable((value) => !value)}
      >
        {showTable ? 'Masquer le tableau' : 'Afficher en tableau'}
      </button>
      <div id={tableId} hidden={!showTable} className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">Jour</th>
              <th scope="col">Ouverts</th>
              <th scope="col">Lus en entier</th>
            </tr>
          </thead>
          <tbody>
            {[...days].reverse().map((day, index) => (
              <tr key={day.date}>
                <th scope="row">{index === 0 ? "Aujourd'hui" : dayLabel.format(asDate(day))}</th>
                <td>{formatCount(day.opened)}</td>
                <td>{formatCount(day.read)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  )
}
