const RELOADED_BUILD_KEY = 'inans_reloaded_for_build';

/**
 * Returns true while the user is actively typing non-empty text in an input/textarea.
 */
export function isUserActivelyTyping(): boolean {
  if (typeof document === 'undefined') return false;
  const active = document.activeElement as HTMLElement | null;
  if (!active) return false;
  if (active.tagName === 'TEXTAREA' || active.tagName === 'INPUT') {
    const val = 'value' in active ? String((active as HTMLInputElement).value || '') : '';
    return val.trim().length > 0;
  }
  return Boolean(active.isContentEditable && (active.textContent || '').trim().length > 0);
}

/**
 * Deletes stale Cache Storage buckets while preserving offline conversation
 * snapshots (and optionally the active build's static icon cache).
 */
export async function purgeStaleAppCaches(options?: {
  includeAllAppCaches?: boolean;
  activeBuildTag?: string;
}): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  const includeAll = Boolean(options?.includeAllAppCaches);
  const activeTag = options?.activeBuildTag || '';
  const activeStaticCache = activeTag ? `inans-static-${activeTag}` : '';
  try {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((key) => {
          if (key.startsWith('inans-conversations')) return false;
          if (!includeAll && activeStaticCache && key === activeStaticCache) return false;
          return true;
        })
        .map((key) => caches.delete(key).catch(() => false))
    );
  } catch {
    // Ignore Cache Storage errors in restricted contexts
  }
}

/**
 * Unregisters service workers, clears cached app buckets and browser HTTP cache
 * (preserving saved conversations, auth cookies, and preferences), and performs
 * a cache-busted reload. Bounded by a short timeout so the button never hangs.
 */
export async function forceRefreshApp(targetBuildId?: string): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem('inans_auto_recover');
    sessionStorage.removeItem('inans_sw_reloaded_build');
    sessionStorage.removeItem('inans_dev_sw_cleaned');
    localStorage.removeItem('inans_cached_app_version');
    if (targetBuildId) {
      sessionStorage.setItem(RELOADED_BUILD_KEY, targetBuildId);
    } else {
      sessionStorage.removeItem(RELOADED_BUILD_KEY);
    }
  } catch {}

  const cleanup = (async () => {
    const tasks: Promise<unknown>[] = [];

    if ('serviceWorker' in navigator) {
      tasks.push(
        navigator.serviceWorker
          .getRegistrations()
          .then((registrations) =>
            Promise.all(
              registrations.map(async (reg) => {
                try {
                  reg.active?.postMessage({ type: 'PURGE_APP_CACHES' });
                  reg.waiting?.postMessage({ type: 'SKIP_WAITING' });
                } catch {}
                await reg.unregister().catch(() => false);
              })
            )
          )
          .catch(() => {})
      );
    }

    tasks.push(purgeStaleAppCaches({ includeAllAppCaches: true }));

    // Ask the server for Clear-Site-Data: "cache" to flush the HTTP disk cache only
    tasks.push(
      fetch(`/api/version?reset=1&_=${Date.now()}`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' },
      }).catch(() => {})
    );

    await Promise.allSettled(tasks);
  })();

  await Promise.race([
    cleanup,
    new Promise<void>((resolve) => window.setTimeout(resolve, 1200)),
  ]);

  const url = new URL(window.location.href);
  url.searchParams.delete('t');
  url.searchParams.delete('reload');
  url.searchParams.delete('clean');
  url.searchParams.delete('reset');
  url.searchParams.set('v', String(Date.now()));
  window.location.replace(url.toString());

  window.setTimeout(() => {
    window.location.reload();
  }, 2500);
}

/**
 * Checks whether the server is serving a newer build than the running bundle
 * and cleanly refreshes once when safe (guarded against reload loops).
 */
export async function checkServerBuildVersion(
  currentBuildId: string,
  options?: { allowWhileTyping?: boolean }
): Promise<boolean> {
  if (typeof window === 'undefined' || !currentBuildId || !navigator.onLine) {
    return false;
  }

  try {
    const res = await fetch(`/api/version?_=${Date.now()}`, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
    });
    if (!res.ok || res.redirected) return false;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return false;

    const data = await res.json();
    const serverBuildId = typeof data?.buildId === 'string' ? data.buildId.trim() : '';
    if (!serverBuildId || serverBuildId === currentBuildId) return false;

    try {
      if (sessionStorage.getItem(RELOADED_BUILD_KEY) === serverBuildId) {
        return false;
      }
    } catch {}

    if (!options?.allowWhileTyping && isUserActivelyTyping()) {
      return false;
    }

    await forceRefreshApp(serverBuildId);
    return true;
  } catch {
    return false;
  }
}

/**
 * Removes transient cache-buster query parameters (?v= / ?t= / ?reset= / ?clean= / ?reload=) after reload.
 */
export function stripCacheBusterParams(): void {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  try {
    const url = new URL(window.location.href);
    const transient = ['v', 't', 'reset', 'clean', 'reload'];
    let changed = false;
    for (const key of transient) {
      if (url.searchParams.has(key)) {
        url.searchParams.delete(key);
        changed = true;
      }
    }
    if (changed) {
      const next = `${url.pathname}${url.search}${url.hash}`;
      window.history.replaceState(window.history.state, '', next || '/');
    }
  } catch {}
}

/**
 * Formats a compact, readable build stamp (e.g. "20261218-0649") from APP_BUILD_TAG.
 */
export function formatShortBuildTag(buildTag?: string): string {
  if (!buildTag) return '';
  const match = buildTag.match(/^b?(\d{8})T?(\d{4})/);
  if (match) return `v${match[1]}-${match[2]}`;
  return buildTag.slice(0, 12);
}
