// The production domain. The brewscout-hyuga alias serves the same build, but Vercel marks it noindex.
export const DEFAULT_SITE_URL = "https://brewscout-peach.vercel.app";

function parseHttpOrigin(raw?: string): string | null {
  const candidate = raw?.trim();
  if (!candidate) return null;
  try {
    const parsed = new URL(candidate);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.origin : null;
  } catch {
    return null;
  }
}

export function getSiteUrl(raw?: string): string {
  return parseHttpOrigin(raw) ?? DEFAULT_SITE_URL;
}

export const SITE_URL = getSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);

export function safeUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.href : null;
  } catch {
    return null;
  }
}

const STORAGE_BUCKET_RE = /^[a-z0-9][a-z0-9_-]*$/i;
const CONTROL_CHAR_RE = /[\x00-\x1f\x7f]/;

/** Builds an encoded public Supabase Storage URL while rejecting path traversal or invalid bases. */
export function buildPublicStorageUrl(
  baseUrl: string,
  bucket: string,
  storagePath: string,
): string | null {
  if (!baseUrl || !bucket || !storagePath) return null;
  if (!STORAGE_BUCKET_RE.test(bucket)) return null;
  if (CONTROL_CHAR_RE.test(storagePath) || storagePath.includes("\\")) return null;
  if (storagePath.startsWith("/") || storagePath.endsWith("/")) return null;

  const origin = parseHttpOrigin(baseUrl);
  if (!origin) return null;

  const encodedSegments: string[] = [];
  for (const segment of storagePath.split("/")) {
    if (!segment || segment === "." || segment === "..") return null;
    let decoded = segment;
    try {
      decoded = decodeURIComponent(segment);
    } catch {
      // Preserve literal '%' characters inside filenames
    }
    if (
      decoded === "." ||
      decoded === ".." ||
      decoded.includes("/") ||
      decoded.includes("\\") ||
      CONTROL_CHAR_RE.test(decoded)
    ) {
      return null;
    }
    try {
      encodedSegments.push(encodeURIComponent(segment));
    } catch {
      return null;
    }
  }

  return `${origin}/storage/v1/object/public/${encodeURIComponent(bucket)}/${encodedSegments.join("/")}`;
}
