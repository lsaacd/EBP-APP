import { useCallback, useEffect, useMemo, useState } from 'react';
import { AUTH_SYNC_API_URL } from '../context/AuthContext';
import { MINISTRIES, ministryDisplayName } from '../data/communityRules';

export type MinistryGroupKey = 'pastoral' | 'local' | 'membership' | 'custom';

export interface ApprovedMinistry {
  slug: string;
  nameEs: string;
  nameEn: string;
  groupKey: MinistryGroupKey;
}

const DEFAULT_GROUP_FOR_KEY = (slug: string): MinistryGroupKey => {
  if (
    slug === 'obispo' ||
    slug === 'pastor' ||
    slug === 'coadjutor' ||
    slug === 'diacono' ||
    slug === 'diaconisa' ||
    slug === 'obrero' ||
    slug === 'evangelizante'
  ) {
    return 'pastoral';
  }
  if (slug === 'hermano' || slug === 'hermana') {
    return 'membership';
  }
  return 'local';
};

const DEFAULT_MINISTRIES: ApprovedMinistry[] = Object.entries(MINISTRIES).map(
  ([slug, [nameEs, nameEn]]) => ({
    slug,
    nameEs,
    nameEn,
    groupKey: DEFAULT_GROUP_FOR_KEY(slug),
  }),
);

let cachedMinistries: ApprovedMinistry[] = DEFAULT_MINISTRIES;
let lastFetchedAt = 0;
let inflight: Promise<ApprovedMinistry[]> | null = null;
const listeners = new Set<() => void>();

const notify = () => {
  for (const fn of listeners) fn();
};

function normalizeGroupKey(value: unknown, slug: string): MinistryGroupKey {
  if (value === 'pastoral' || value === 'local' || value === 'membership' || value === 'custom') {
    return value;
  }
  return Object.prototype.hasOwnProperty.call(MINISTRIES, slug)
    ? DEFAULT_GROUP_FOR_KEY(slug)
    : 'custom';
}

function mergeMinistries(remote: unknown): ApprovedMinistry[] {
  if (!Array.isArray(remote)) return DEFAULT_MINISTRIES;
  const map = new Map<string, ApprovedMinistry>(
    DEFAULT_MINISTRIES.map((m) => [m.slug, m]),
  );
  for (const row of remote) {
    if (
      row &&
      typeof row === 'object' &&
      typeof (row as any).slug === 'string' &&
      typeof (row as any).nameEs === 'string' &&
      typeof (row as any).nameEn === 'string'
    ) {
      const slug = String((row as any).slug).trim();
      if (slug) {
        map.set(slug, {
          slug,
          nameEs: String((row as any).nameEs).trim(),
          nameEn: String((row as any).nameEn).trim(),
          groupKey: normalizeGroupKey((row as any).groupKey, slug),
        });
      }
    }
  }
  return Array.from(map.values());
}

export async function fetchApprovedMinistries(force = false): Promise<ApprovedMinistry[]> {
  if (!force && lastFetchedAt > 0 && Date.now() - lastFetchedAt < 90_000) {
    return cachedMinistries;
  }
  if (inflight && !force) return inflight;
  inflight = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);
    try {
      const res = await fetch(`${AUTH_SYNC_API_URL}/ministries`, {
        signal: controller.signal,
      });
      if (!res.ok) return cachedMinistries;
      const data = await res.json().catch(() => null);
      if (data && Array.isArray(data.ministries)) {
        cachedMinistries = mergeMinistries(data.ministries);
        lastFetchedAt = Date.now();
        notify();
      }
      return cachedMinistries;
    } catch {
      return cachedMinistries;
    } finally {
      clearTimeout(timer);
      inflight = null;
    }
  })();
  return inflight;
}

export function getCachedMinistryMap(): Record<string, ApprovedMinistry> {
  const out: Record<string, ApprovedMinistry> = {};
  for (const m of cachedMinistries) out[m.slug] = m;
  return out;
}

export function resolveMinistryName(slug: string | null | undefined, es: boolean): string {
  return ministryDisplayName(slug, es, getCachedMinistryMap());
}

export function useApprovedMinistries() {
  const [ministries, setMinistries] = useState<ApprovedMinistry[]>(() => cachedMinistries);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const onUpdate = () => setMinistries(cachedMinistries);
    listeners.add(onUpdate);
    onUpdate();
    void fetchApprovedMinistries(false);
    return () => {
      listeners.delete(onUpdate);
    };
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      await fetchApprovedMinistries(true);
    } finally {
      setLoading(false);
    }
  }, []);

  const bySlug = useMemo(() => {
    const out: Record<string, ApprovedMinistry> = {};
    for (const m of ministries) out[m.slug] = m;
    return out;
  }, [ministries]);

  return { ministries, bySlug, loading, refresh };
}
