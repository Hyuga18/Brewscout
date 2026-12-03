export const DEFAULT_SITE_URL = "https://brewscout-hyuga.vercel.app";

export function getSiteUrl(raw?: string): string {
  const candidate = raw?.trim();
  if (!candidate) return DEFAULT_SITE_URL;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return DEFAULT_SITE_URL;
    }
    return parsed.origin;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

export const SITE_URL = getSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);
