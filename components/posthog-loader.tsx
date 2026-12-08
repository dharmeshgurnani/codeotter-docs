'use client';

import { useEffect } from 'react';
import type { PostHog } from 'posthog-js';
import { CHOICE_EVENT, DOCS_HOST, installGate, type AnalyticsGate } from '@/lib/analytics-gate';

const KEY = 'phc_xA637Y7FFaaS6LnxA86fvPGjig7sWvJfmQ5LbsiMCXHJ';
const HOST = 'https://p.codeotter.io';
const EVENTS = ['scroll', 'click', 'keydown', 'pointerdown', 'touchstart'];

// COD-960 (COD-1087 decision A): docs keeps PostHog's state under its own name, so the Accept cookie is `ph_docs`,
// host-only on docs.codeotter.io, and never the website's `ph_<key>_posthog` cookie on .codeotter.io.
const PERSISTENCE_NAME = 'docs';
const OWN = 'ph_docs'; // ph_docs, ph_docs_window_id, ph_docs_primary_window_exists, ...
const LEGACY = `ph_${KEY}_`; // what the loader before COD-960 wrote here: ph_<key>_posthog, ph_<key>_window_id, ...
const LEGACY_COOKIE = `ph_${KEY}_posthog`;
const CONSENT = `__ph_opt_in_out_${KEY}`; // the SDK's consent flag, not renamed by persistence_name

function stores(): Storage[] {
  const found: Storage[] = [];
  for (const name of ['localStorage', 'sessionStorage'] as const) {
    try {
      found.push(window[name]);
    } catch {}
  }
  return found;
}

function keysWith(store: Storage, prefix: string): string[] {
  const found: string[] = [];
  try {
    for (let i = 0; i < store.length; i++) {
      const k = store.key(i);
      if (k && k.startsWith(prefix)) found.push(k);
    }
  } catch {}
  return found;
}

function drop(store: Storage, ...prefixes: string[]) {
  for (const prefix of prefixes) {
    for (const k of keysWith(store, prefix)) {
      try {
        store.removeItem(k);
      } catch {}
    }
  }
}

function expire(name: string, domain?: string) {
  try {
    document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain ? `; domain=${domain}` : ''}`;
  } catch {}
}

// Decision A, legacy cleanup. The loader before COD-960 kept PostHog's state under ph_<key>_* in this origin's storage and
// in the ph_<key>_posthog cookie on .codeotter.io, which is also the website's Accept cookie. While this origin's storage
// still holds those keys, this browser ran the old loader: remove them and that cookie together, once. With no such
// keys the cookie is the website's and is never touched from here.
function cleanLegacy() {
  const all = stores();
  if (!all.some((s) => keysWith(s, LEGACY).length > 0)) return;
  for (const s of all) drop(s, LEGACY);
  expire(LEGACY_COOKIE, '.codeotter.io');
  expire(LEGACY_COOKIE);
}

// Outside Accept docs keeps no PostHog state (COD-1088 F1, F2): no consent flag, no cookie, no ph_docs* key.
function purgeOwn() {
  for (const s of stores()) drop(s, OWN, LEGACY);
  try {
    window.localStorage.removeItem(CONSENT);
  } catch {}
  expire(OWN);
}

type Consent = Pick<
  PostHog,
  'has_opted_in_capturing' | 'opt_in_capturing' | 'opt_out_capturing' | 'clear_opt_in_out_capturing'
>;

// Put the SDK in step with the gate: Accept opts in; anything else opts out and leaves nothing behind.
function sync(ph: Consent, gate: AnalyticsGate) {
  try {
    if (gate.mode() === 'full') {
      if (!ph.has_opted_in_capturing()) ph.opt_in_capturing({ captureEventName: false });
    } else {
      if (ph.has_opted_in_capturing()) {
        ph.opt_out_capturing();
        ph.clear_opt_in_out_capturing();
      }
      purgeOwn();
    }
  } catch {}
}

export function PostHogLoader() {
  useEffect(() => {
    if (window.location.hostname !== DOCS_HOST) return;
    let started = false;
    let idleId: number | undefined;
    let timerId: number | undefined;

    function stop() {
      EVENTS.forEach((type) => window.removeEventListener(type, start, true));
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      window.clearTimeout(timerId);
    }

    async function start() {
      if (started) return;
      started = true;
      stop();
      const gate = installGate();
      if (!gate || gate.mode() === 'off') return;
      const { default: posthog } = await import('posthog-js');
      if (posthog.__loaded) return;
      // Read the mode only now: a click on Accept or Decline that woke this loader has been stored by this point.
      const mode = gate.mode();
      if (mode === 'off') return;
      cleanLegacy();
      if (mode !== 'full') purgeOwn(); // before init, so the SDK never boots from a stored ID (COD-1088 F2)
      posthog.init(KEY, {
        api_host: HOST,
        defaults: '2025-05-24',
        person_profiles: 'identified_only',
        disable_session_recording: true,
        capture_pageview: 'history_change',
        cookieless_mode: 'on_reject',
        opt_out_capturing_by_default: true,
        persistence_name: PERSISTENCE_NAME,
        cross_subdomain_cookie: false,
        // Docs uses no feature flags. Outside Accept the page must not ask /flags/ at all (COD-1088 F3); the setting
        // is read once at init, so a page that starts outside Accept keeps flags off until the next load.
        advanced_disable_flags: mode !== 'full',
        loaded: (ph) => sync(ph, gate),
      });
      window.addEventListener(CHOICE_EVENT, () => sync(posthog, gate));
    }

    EVENTS.forEach((type) => window.addEventListener(type, start, { capture: true, passive: true }));
    if (typeof window.requestIdleCallback === 'function') idleId = window.requestIdleCallback(start, { timeout: 3000 });
    else timerId = window.setTimeout(start, 3000);
    return stop;
  }, []);

  return null;
}
