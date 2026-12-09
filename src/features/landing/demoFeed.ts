import type { FeedCard } from '../feed/useFeed'
// Free photos (Unsplash licence, through Lorem Picsum), served by the site itself so the page calls no third party.
import alpes from './images/alpes.jpg'
import cinema from './images/cinema.jpg'
import lac from './images/lac.jpg'
import velo from './images/velo.jpg'

const hour = 3_600_000
const topic = (id: number, slug: string, label: string) => [{ id, slug, label }]

/**
 * Invented articles from invented sources, to show the feed to a visitor. Nothing here is a real publisher's work;
 * the photos are free images bundled with the site, and the `.demo` addresses lead nowhere (the demo cancels the click).
 */
export const demoFeed: FeedCard[] = [
  {
    articleId: 'demo-1',
    url: 'https://sciences-hebdo.demo/article',
    title: 'Sous la glace du lac Baïkal, des chercheurs écoutent les bactéries respirer',
    summary: "Une équipe internationale a passé l'hiver sur le lac pour mesurer comment la vie microbienne traverse les mois de nuit.",
    imageUrl: lac,
    sourceName: 'Sciences Hebdo',
    publishedAt: new Date(Date.now() - 2 * hour).toISOString(),
    wordCount: 1150,
    topics: topic(1, 'sciences', 'Sciences'),
    reason: 'onboarding',
  },
  {
    articleId: 'demo-2',
    url: 'https://regards-culture.demo/article',
    title: 'Les petites salles de cinéma retrouvent leur public en semaine',
    summary: 'Séances du midi, avant-premières et cartes à prix fixe : les exploitants indépendants racontent ce qui a changé.',
    imageUrl: cinema,
    sourceName: 'Regards culture',
    publishedAt: new Date(Date.now() - 5 * hour).toISOString(),
    wordCount: 820,
    topics: topic(3, 'culture', 'Culture'),
    reason: 'similar',
  },
  {
    articleId: 'demo-3',
    url: 'https://terre-climat.demo/article',
    title: 'Dans les Alpes, les refuges apprennent à vivre avec moins de neige',
    summary: 'Gardiens et guides adaptent les saisons, les itinéraires et les réserves d’eau à des hivers plus courts.',
    imageUrl: alpes,
    sourceName: 'Terre et climat',
    publishedAt: new Date(Date.now() - 9 * hour).toISOString(),
    wordCount: 1430,
    topics: topic(9, 'environnement', 'Environnement'),
    reason: 'explore',
  },
  {
    articleId: 'demo-4',
    url: 'https://journal-du-stade.demo/article',
    title: 'Le vélo de course féminin attire des sponsors jusque-là absents',
    summary: 'Audiences en hausse et calendrier étoffé : les équipes signent leurs premiers contrats pluriannuels.',
    imageUrl: velo,
    sourceName: 'Le Journal du stade',
    publishedAt: new Date(Date.now() - 20 * hour).toISOString(),
    wordCount: 690,
    topics: topic(4, 'sport', 'Sport'),
    reason: 'onboarding',
  },
].map((item, index) => ({ ...item, language: 'fr', wordCountFromSummary: false, liked: false, saved: false, position: index }))

/** An article without a photo, as the feed shows one: its topic's colours, its title large. */
export const demoTextCard: FeedCard = {
  articleId: 'demo-5',
  url: 'https://regards-culture.demo/article',
  title: 'Pourquoi les bibliothèques de quartier ouvrent désormais le dimanche',
  summary: 'Trois villes ont tenté l’expérience il y a un an. Les habitants y viennent lire, travailler ou simplement se retrouver.',
  sourceName: 'Regards culture – Société',
  publishedAt: new Date(Date.now() - 3 * hour).toISOString(),
  wordCount: 960,
  topics: topic(3, 'culture', 'Culture'),
  reason: 'similar',
  language: 'fr',
  wordCountFromSummary: false,
  liked: false,
  saved: false,
  position: 0,
}
