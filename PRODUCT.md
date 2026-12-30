# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two audiences, weighted equally:

- **Alf, the author**, keeping a personal record of culinary experiences to look back on.
- **Visitors** deciding where or what to eat, mainly in Mérida, Yucatán, plus the other places Alf visits.

## Product Purpose

A personal food blog for sharing what Alf eats and what they think about it: food quality, hospitality and service, and price point. It also serves as practice for writing in Spanish and English and for web development. It works when it holds up both as a diary and as a useful read for someone choosing a place or dish.

## Positioning

- Dish-by-dish reviews: each dish has its own rating and page, separate from the place's overall score.
- One person's honest, casual thoughts and feelings, not a guide or a professional critic.
- An independent small-web site: no ads or promotion, open source, away from the big social platforms.
- Every entry is written in both Mexican Spanish and English.

## Capabilities and Constraints

- Static Astro site with reviews (dishes), establishments (places) and announcements, all in MDX.
- Spanish is the default at `/`; English is mirrored under `/en/`. Every page and UI label exists in both.
- Ratings run 0–5 with halves. A place's rating is Alf's overall score, never an average of its dishes or branches.
- A place with several locations is one entry, with its dishes filterable by branch.
- Search (Pagefind) works only on the built site. Each language has its own RSS feed.
- Light and dark themes must both be kept, with the switch in the header.
- Stay fast and simple: static, little JavaScript, no ads. Google Analytics counts visits and is disclosed in the footer; no other trackers.

## Brand Commitments

- Names: "El blog de comida de Alf" (Spanish), "Alf's food blog" (English).
- Voice: casual, personal, first person. Spanish is Mexican Spanish.
- Review text stays as Alf wrote it: no rewriting and no invented claims.

## Evidence on Hand

- Published dish reviews: `src/content/reviews/{es,en}/`
- Published places: `src/content/establishments/{es,en}/`
- The blog's stated intent: `src/content/announcements/en/hello-blog.mdx`
- No testimonials, press or audience figures exist; do not fabricate any.

## Product Principles

1. Serve the diary and the visitor equally; neither at the other's expense.
2. The dish is the main unit; the place gives it context.
3. Alf's own words and honest scores lead.
4. Spanish and English stay in step.
5. Keep it light, independent and free of promotion.
