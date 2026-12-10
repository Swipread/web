# Landing page

What a visitor sees on `/`: what Swipread is, shown through the app itself, then signing up or signing in. Code: `src/features/landing/`.

## Route

`/` is shared with the feed. `RequireAuth` renders `LandingPage` there when there is no session, instead of redirecting to `/connexion`; a signed-in reader gets the feed on the same address. Every other protected page still redirects to `/connexion?redirect=…`. The name on the login and sign-up pages links back to `/` (« Swipread, accueil »).

## Screen

`LandingPage`, one centred column (composition chosen by the product owner over a two-column page and a page built as a feed):

1. Sticky bar: the name and « Se connecter ».
2. Hero: the title (`h1`), one sentence, « Créer un compte » and « Déjà inscrit ? Se connecter ».
3. The live feed (`LandingDemo`) as a wide band.
4. Three sections, one idea each, on alternating grounds (`--color-bg` / `--color-bg-subtle`): words on one side, a piece of the app on the other on screens from 900px wide, stacked below that.
   - « Un article par écran. »: the real `TopicPicker` on a sample of topics, which the visitor can tick.
   - « Chez l'éditeur, comme il l'a écrit. »: a `LandingDemo` with one article without a photo, as the feed draws it.
   - « Vos lectures restent les vôtres. »: the profile's « Zone sensible » block, shown as it appears there (`inert`: neither focusable nor read as a control), captioned « Dans votre profil, à tout moment. ».
5. « Questions fréquentes »: native `<details>` elements, a plus that turns into a cross when open.
6. Last call « Votre fil vous attend. » with the same two links.
7. Footer (landing page only): the name and one line, links « Créer un compte », « Se connecter », « Questions fréquentes » (anchor `#questions`, smooth unless reduced motion is asked) and « Mentions légales », then « © 2026 Swipread ».

All words are in `landingCopy.ts` (validated by the product owner); the privacy and FAQ answers were checked against the code and the API (what is kept, what the admin sees, what account deletion erases). Change them there, and only if the app changes too.

The tab title is « Swipread : des articles qui vous ressemblent » while the page is shown. `index.html` carries the description and the Open Graph tags used when the address is shared.

## Legal notice

`/mentions-legales` → `LegalPage`, open with or without a session: editor (the Swipread team, a course project), contact address, host (OVH SAS), publishers' rights on titles, summaries and images, and the personal-data text of the landing page. The name links back to `/`; the tab title is « Mentions légales · Swipread ». The contact address `contact@swipread.euromov.fr` is not created on the mail server yet.

## The demo feed

`LandingDemo` is the feed's own `AmbientField`, `ArticleCard` and `ArticleActions` with `useActiveIndex` (shared in `src/ui/article/`), in a frame (container queries make the card fit the frame, not the window). It runs on `demoFeed.ts`: invented articles from invented sources, `.demo` addresses, and four free photos (Unsplash licence, taken through Lorem Picsum) bundled in `images/`, so the page calls no third party.

- It scrolls with the mouse, a finger, or the arrow keys once focused (the scroller is focusable). Past its last article the wheel goes on scrolling the page.
- Like and save toggle locally. Opening an article, sharing and « Pas intéressé » are cancelled and show the toast « Article inventé pour la démonstration. ».
- Nothing is sent: no API call, no tracking event.

## Tests

`landing.test.tsx`: the sections and the tab title, the demo (four articles, a like that toggles, the toast on opening that keeps the visitor on the page, no API call, no tracker event), the topic picker, the questions, the sign-up and sign-in links, the footer and the legal notice. The route itself is tested in `auth/auth.test.tsx` (`guards`).
