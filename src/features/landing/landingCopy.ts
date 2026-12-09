/** The landing page's words, validated by the product owner on 2026-12-09. */
export const copy = {
  hero: {
    title: 'Des articles qui vous ressemblent, un défilement à la fois.',
    lead: 'Swipread choisit pour vous des articles de médias français et vous les présente un par un. Faites défiler, ouvrez ceux qui vous intéressent.',
  },
  how: {
    title: 'Un article par écran.',
    lead: 'Choisissez au moins trois thèmes. Votre fil commence par eux, puis apprend de ce que vous lisez.',
    points: [
      { title: 'Faites défiler.', text: "Un geste pour passer à l'article suivant." },
      { title: 'Réagissez.', text: 'Aimez, sauvegardez pour plus tard, partagez, ou dites « Pas intéressé ».' },
      {
        title: 'Sachez pourquoi.',
        text: "Chaque article dit pourquoi il est là : « D'après vos centres d'intérêt », « Proche de vos lectures », « Pour découvrir autre chose ».",
      },
    ],
  },
  publishers: {
    title: "Chez l'éditeur, comme il l'a écrit.",
    lead: "Les titres et les résumés ne sont jamais réécrits. Pour lire un article en entier, vous l'ouvrez sur le site de son éditeur. Les sources sont choisies une à une par l'équipe de Swipread.",
  },
  privacy: {
    title: 'Vos lectures restent les vôtres.',
    lead: 'Swipread retient ce que vous lisez, aimez, sauvegardez ou écartez, pour composer votre fil. Pas de publicité, aucun outil de mesure tiers.',
    points: [
      "L'équipe ne voit jamais vos lectures ni vos « j'aime » : seulement la date de votre dernière visite et le nombre d'articles ouverts.",
      "Supprimer votre compte, depuis votre profil, efface tout : compte, thèmes, sauvegardes, historique et lectures. Les copies de sauvegarde du serveur l'oublient sous sept jours.",
    ],
  },
  faq: { title: 'Questions fréquentes' },
  end: { title: 'Votre fil vous attend.' },
  footer: { line: 'Des articles de médias français, un par écran.' },
} as const

/** Questions a visitor asks before signing up, validated on 2026-12-09. Each answer was checked against the app. */
export const faq = [
  { question: 'Swipread est-il gratuit ?', answer: "Oui. Il n'y a ni abonnement ni publicité." },
  {
    question: 'Faut-il créer un compte ?',
    answer:
      "Oui, avec un email et un mot de passe : c'est ce qui permet à votre fil de se souvenir de vos choix. Vous pouvez commencer à lire avant même de confirmer votre adresse.",
  },
  {
    question: 'Sur quels appareils ?',
    answer:
      "Sur ordinateur, tablette et téléphone, dans votre navigateur. Il n'y a rien à installer ; sur téléphone, vous pouvez l'ajouter à votre écran d'accueil.",
  },
  {
    question: "D'où viennent les articles ?",
    answer:
      "De médias français choisis par l'équipe de Swipread. Le fil reprend leurs titres et leurs résumés, et l'article complet se lit sur leur site.",
  },
  {
    question: 'Puis-je changer mes thèmes ?',
    answer: "Oui, à tout moment depuis votre profil. Vos lectures continuent aussi d'orienter le fil.",
  },
] as const
