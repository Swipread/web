import styles from './topicField.module.css'

const SLUGS = ['environment', 'science', 'culture', 'politics', 'economy', 'tech', 'sport', 'health'] as const
type ColouredSlug = (typeof SLUGS)[number]

/** French slugs, as an administrator creates them from French labels, mapped to the colours of the same topic. */
const ALIASES: Record<string, ColouredSlug> = {
  environnement: 'environment',
  sciences: 'science',
  politique: 'politics',
  economie: 'economy',
  sante: 'health',
}

function colouredSlug(slug: string | undefined): ColouredSlug | undefined {
  if (slug === undefined) return undefined
  if ((SLUGS as readonly string[]).includes(slug)) return slug as ColouredSlug
  return ALIASES[slug]
}

/** Whether the topic has colours of its own (others get the neutral gradient). */
export function hasTopicColours(slug: string | undefined) {
  return colouredSlug(slug) !== undefined
}

/** Class painting the topic's gradient; topics without their own colours get the neutral one. */
export function topicFieldClass(slug: string | undefined) {
  const coloured = colouredSlug(slug)
  return coloured ? styles[coloured] : styles.default
}
