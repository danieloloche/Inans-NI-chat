import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import 'katex/dist/katex.min.css';
import './index.css';
import {
  checkServerBuildVersion,
  isUserActivelyTyping,
  purgeStaleAppCaches,
  stripCacheBusterParams,
} from './utils/appUpdate';

stripCacheBusterParams();

// Performance diagnostic timer
const mountStartTime = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
console.log('[Inans Diagnostics] main.tsx execution initiated at 0ms');

// Robust class-based dismissal style injection
const ensureDismissalStyles = () => {
  if (!document.getElementById('inans-robust-dismiss-style')) {
    const style = document.createElement('style');
    style.id = 'inans-robust-dismiss-style';
    style.textContent = `
      .inans-preboot-dismissed,
      .preboot-dismissed,
      #inans-initial-preboot.inans-preboot-dismissed,
      #inans-initial-preboot.preboot-dismissed {
        display: none !important;
        z-index: -9999 !important;
        pointer-events: none !important;
        opacity: 0 !important;
        visibility: hidden !important;
      }
    `;
    document.head.appendChild(style);
  }
};
ensureDismissalStyles();

/**
 * Robustly dismisses preboot splash screen by applying both class-based rules,
 * direct inline style overrides, and unmounting from the DOM.
 */
function dismissPrebootRobust(source: string) {
  const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  const elapsed = Math.round(now - mountStartTime);
  console.log(`[Inans Diagnostics] (${elapsed}ms) Preboot dismissal triggered via ${source}`);

  ensureDismissalStyles();

  if (document.body) {
    document.body.classList.add('inans-loaded');
  }

  const el = document.getElementById('inans-initial-preboot');
  if (el) {
    el.classList.add('inans-preboot-dismissed', 'preboot-dismissed');
    el.style.setProperty('display', 'none', 'important');
    el.style.setProperty('z-index', '-9999', 'important');
    el.style.setProperty('pointer-events', 'none', 'important');
    el.style.setProperty('opacity', '0', 'important');
    el.style.setProperty('visibility', 'hidden', 'important');

    try {
      if (el.parentNode) {
        el.parentNode.removeChild(el);
        console.log(`[Inans Diagnostics] (${elapsed}ms) Preboot overlay removed from DOM.`);
      }
    } catch (e) {
      console.warn('[Inans Diagnostics] Error removing preboot DOM node:', e);
    }
  }

  if (typeof (window as any).dismissPreboot === 'function') {
    try {
      (window as any).dismissPreboot(source);
    } catch {}
  }
}

// 1. Immediate dismissal before React mount begins
dismissPrebootRobust('react-pre-mount');

// 2. Failsafe timer (guarantees dismissal even if mount encounters heavy synchronous tasks)
setTimeout(() => {
  dismissPrebootRobust('react-mount-failsafe-100ms');
}, 100);

const rootElement = document.getElementById('root');
if (rootElement) {
  const root = createRoot(rootElement);
  
  root.render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>,
  );

  // Monitor time between component mounting and preboot dismissal
  requestAnimationFrame(() => {
    try { sessionStorage.removeItem('inans_auto_recover'); } catch {}
    const postMountTime = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    const elapsed = Math.round(postMountTime - mountStartTime);
    console.log(`[Inans Diagnostics] React component mounted to DOM in ${elapsed}ms`);
    dismissPrebootRobust('react-post-mount-raf');

    // Secondary idle-time confirmation
    if ('requestIdleCallback' in window) {
      (window as any).requestIdleCallback(() => {
        dismissPrebootRobust('idle-callback-confirmation');
      }, { timeout: 300 });
    }
  });
}

// Handle service worker lifecycle & live server version checks promptly so users never run stale cached bundles
const initServiceWorker = () => {
  const buildId = typeof __APP_BUILD_ID__ !== 'undefined' ? __APP_BUILD_ID__ : '';
  const buildTag = typeof __APP_BUILD_TAG__ !== 'undefined' ? __APP_BUILD_TAG__ : '';

  if (import.meta.env.PROD && buildId) {
    try {
      const prevVersion = localStorage.getItem('inans_cached_app_version');
      if (prevVersion !== buildId) {
        localStorage.setItem('inans_cached_app_version', buildId);
        void purgeStaleAppCaches({ activeBuildTag: buildTag });
      }
    } catch {}
  }

  let swRegistration: ServiceWorkerRegistration | null = null;
  let lastCheckAt = 0;

  const runUpdateCheck = (allowWhileTyping = false) => {
    const now = Date.now();
    if (!allowWhileTyping && now - lastCheckAt < 10000) return;
    if (!allowWhileTyping && isUserActivelyTyping()) return;
    lastCheckAt = now;
    if (swRegistration) {
      swRegistration.update().catch(() => {});
    }
    if (buildId) {
      void checkServerBuildVersion(buildId, { allowWhileTyping });
    }
  };

  if (buildId) {
    // Verify immediately once the page settles, then whenever the user returns or every 45s
    window.setTimeout(() => runUpdateCheck(true), 800);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        runUpdateCheck(false);
      }
    });
    window.addEventListener('focus', () => runUpdateCheck(false));
    window.addEventListener('online', () => runUpdateCheck(false));
    window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        runUpdateCheck(false);
      }
    }, 45000);
  }

  if (!('serviceWorker' in navigator)) return;

  if (import.meta.env.PROD) {
    let seenController = Boolean(navigator.serviceWorker.controller);
    const reloadFlagKey = 'inans_sw_reloaded_build';

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!seenController) {
        // First-ever SW claim on a brand-new install; remember so the NEXT update reloads cleanly
        seenController = true;
        return;
      }
      const reloadFresh = () => {
        try {
          const url = new URL(window.location.href);
          url.searchParams.set('v', String(Date.now()));
          window.location.replace(url.toString());
        } catch {
          window.location.reload();
        }
      };
      try {
        const marker = buildId || 'prod';
        if (sessionStorage.getItem(reloadFlagKey) !== marker) {
          sessionStorage.setItem(reloadFlagKey, marker);
          reloadFresh();
        }
      } catch {
        reloadFresh();
      }
    });

    const activateWaitingWorker = (worker: ServiceWorker | null | undefined) => {
      if (worker) {
        try {
          worker.postMessage({ type: 'SKIP_WAITING' });
        } catch {}
      }
    };

    navigator.serviceWorker
      .register('/sw.js', { updateViaCache: 'none' })
      .then((registration) => {
        swRegistration = registration;
        console.log('inans PWA ServiceWorker registered with scope:', registration.scope);

        if (registration.waiting) {
          activateWaitingWorker(registration.waiting);
        }

        registration.addEventListener('updatefound', () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              activateWaitingWorker(installing);
            }
          });
        });

        registration.update().catch(() => {});
      })
      .catch((err) => {
        console.log('inans PWA ServiceWorker registration notice:', err);
      });
  } else {
    // In development, unregister any stale service workers and clear static caches immediately
    navigator.serviceWorker.getRegistrations().then(async (registrations) => {
      if (registrations.length > 0) {
        await Promise.all(registrations.map((r) => r.unregister().catch(() => false)));
        try {
          if (sessionStorage.getItem('inans_dev_sw_cleaned') !== '1') {
            sessionStorage.setItem('inans_dev_sw_cleaned', '1');
            window.location.reload();
          }
        } catch {}
      }
    }).catch(() => {});

    void purgeStaleAppCaches({ includeAllAppCaches: true });
  }
};

initServiceWorker();
