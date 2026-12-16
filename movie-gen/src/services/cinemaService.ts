import {
  buildVerifiedCatalog,
  CATALOG,
  hasValidPosterAndTrailer,
  TARGET_MEDIA_COUNT,
} from '../data';
import type { MediaItem } from '../data';

export function hasLiveApi(): boolean {
  return Boolean(import.meta.env.VITE_TMDB_API_KEY);
}

export async function searchLiveCatalog(
  _query: string,
  _lang: 'uk' | 'en'
): Promise<MediaItem[]> {
  return [];
}

/**
 * Об'єднує локальний каталог і додаткові позиції, відкидаючи усе без постера або трейлера,
 * та гарантує мінімум 150 валідних фільмів і серіалів.
 */
export function getMergedCatalog(
  extraItems: Partial<MediaItem>[] = [],
  targetCount: number = TARGET_MEDIA_COUNT
): MediaItem[] {
  const validExtra = extraItems.filter(hasValidPosterAndTrailer);
  return buildVerifiedCatalog([...validExtra, ...CATALOG], targetCount);
}

export function buildShareableRoomUrl(votes: Record<string, 'yes' | 'maybe' | 'no'>): string {
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('room', encodeURIComponent(JSON.stringify(votes)));
    return url.toString();
  } catch {
    return window.location.href;
  }
}

export function readRoomFromUrl(): Record<string, 'yes' | 'maybe' | 'no'> | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('room');
    if (!raw) return null;
    const parsed = JSON.parse(decodeURIComponent(raw));
    if (parsed && typeof parsed === 'object') {
      return parsed as Record<string, 'yes' | 'maybe' | 'no'>;
    }
    return null;
  } catch {
    return null;
  }
}