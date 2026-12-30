import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import type { Lang } from '../i18n/ui';
import { getReviews, type Review } from './reviews';

export type Establishment = CollectionEntry<'establishments'>;

/** The slug part of an establishment id, without the leading language folder. */
export function establishmentSlug(entry: Establishment): string {
  return entry.id.replace(/^(es|en)\//, '');
}

/** All published establishments for a language, newest first. */
export async function getEstablishments(lang: Lang): Promise<Establishment[]> {
  const items = await getCollection(
    'establishments',
    ({ data, id }) =>
      data.lang === lang &&
      id.startsWith(`${lang}/`) &&
      (import.meta.env.PROD ? !data.draft : true),
  );
  return items.sort((a, b) => {
    const byDate = b.data.pubDate.valueOf() - a.data.pubDate.valueOf();
    if (byDate !== 0) return byDate;
    // Language-independent tiebreaker so places with the same pubDate order
    // identically across languages (translationKey is shared; slug as fallback).
    const ka = a.data.translationKey ?? establishmentSlug(a);
    const kb = b.data.translationKey ?? establishmentSlug(b);
    return ka.localeCompare(kb);
  });
}

/**
 * Published reviews (in the establishment's language) whose `establishment`
 * field points at this establishment, newest first.
 */
export async function getReviewsForEstablishment(
  entry: Establishment,
): Promise<Review[]> {
  const reviews = await getReviews(entry.data.lang);
  return reviews.filter((review) => review.data.establishment?.id === entry.id);
}

/**
 * Published establishments with their dish count, most recently visited first:
 * ordered by the newer of the place's own pubDate and its latest dish.
 */
export async function getRecentlyVisited(
  lang: Lang,
): Promise<{ establishment: Establishment; dishCount: number }[]> {
  const items = await Promise.all(
    (await getEstablishments(lang)).map(async (establishment) => {
      const dishes = await getReviewsForEstablishment(establishment);
      const lastVisit = Math.max(
        establishment.data.pubDate.valueOf(),
        ...dishes.map((dish) => dish.data.pubDate.valueOf()),
      );
      return { establishment, dishCount: dishes.length, lastVisit };
    }),
  );
  return items.sort((a, b) => b.lastVisit - a.lastVisit);
}

/**
 * The establishment a review belongs to, if its page exists. Drafts aren't
 * built in production, so linking to one would 404.
 */
export async function getLinkableEstablishment(
  review: Review,
): Promise<Establishment | undefined> {
  const { establishment } = review.data;
  const entry = establishment && (await getEntry(establishment));
  return entry && !(import.meta.env.PROD && entry.data.draft) ? entry : undefined;
}

/**
 * Name of the location a review was eaten at, if it sets `branch`. Throws on an
 * unknown id so a typo fails the build.
 */
export async function getBranchName(review: Review): Promise<string | undefined> {
  const { branch, establishment } = review.data;
  if (!branch) return undefined;
  const entry = establishment && (await getEntry(establishment));
  const match = entry?.data.branches.find((b) => b.id === branch);
  if (!match) {
    throw new Error(
      `Review "${review.id}": branch "${branch}" is not listed in the branches of its establishment (${establishment?.id ?? 'none set'}).`,
    );
  }
  return match.name;
}
