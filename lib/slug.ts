export const PLACEHOLDER_CAFE_SLUG = "__placeholder__";
export const MAX_CAFE_SLUG_LENGTH = 128;

const CAFE_SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Matches the Postgres `cafes` slug CHECK constraint plus a bounded max length. */
export function isValidCafeSlug(slug: string): boolean {
  return slug.length > 0 && slug.length <= MAX_CAFE_SLUG_LENGTH && CAFE_SLUG_RE.test(slug);
}

export function buildCafeStaticParams(
  cafes: ReadonlyArray<{ slug: string }>,
): Array<{ slug: string }> {
  if (cafes.length === 0) {
    return [{ slug: PLACEHOLDER_CAFE_SLUG }];
  }
  return cafes.map((cafe) => ({ slug: cafe.slug }));
}
