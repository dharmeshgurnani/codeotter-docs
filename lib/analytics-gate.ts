// COD-960: the docs analytics gate, the same contract as the website's (codeotter-website src/scripts/analytics-gate.js,
// COD-958) kept as a module. window.__coAnalytics.mode() is what the PostHog loader and the banner read:
//   off  - ?internal=1 (or the stored co_internal=1), or the gate failed: PostHog does not start
//   anon - Do Not Track, no choice yet, or Decline: PostHog runs cookieless and persists nothing
//   full - Accept: PostHog keeps its own first-party cookie (ph_docs, docs.codeotter.io only)
// Priority: internal > DNT > saved choice (localStorage co_analytics) > no choice.
// docs.codeotter.io asks on its own (COD-1087 decision A): the choice lives in this origin's localStorage and does not
// carry over from codeotter.io. The gate is installed on docs.codeotter.io only, so previews and localhost send nothing
// and show no banner.

export type Choice = 'accept' | 'decline';
export type Mode = 'off' | 'anon' | 'full';

export interface AnalyticsGate {
  mode(): Mode;
  choice(): Choice | null;
  canChoose(): boolean;
  needsBanner(): boolean;
  set(choice: Choice): void;
}

declare global {
  interface Window {
    __coAnalytics?: AnalyticsGate;
  }
}

export const DOCS_HOST = 'docs.codeotter.io';
/** Fired on window by set(): detail { choice, mode }. The loader applies it to the SDK, the banner re-renders. */
export const CHOICE_EVENT = 'co:analytics-choice';
/** Fired on window by the sidebar "Analytics choices" button: the banner shows again. */
export const REOPEN_EVENT = 'co:analytics-reopen';

const CHOICE_KEY = 'co_analytics';
const INTERNAL_KEY = 'co_internal';

function internalFlag(): boolean {
  const m = /[?&]internal=([^&#]*)/.exec(window.location.search);
  try {
    const ls = window.localStorage;
    if (m && m[1] === '1') ls.setItem(INTERNAL_KEY, '1');
    else if (m && m[1] === '0') ls.removeItem(INTERNAL_KEY);
    return ls.getItem(INTERNAL_KEY) === '1';
  } catch {
    return false;
  }
}

function dntFlag(): boolean {
  try {
    const nav = navigator as Navigator & { msDoNotTrack?: string | null };
    const win = window as Window & { doNotTrack?: string | null };
    for (const v of [nav.doNotTrack, win.doNotTrack, nav.msDoNotTrack]) {
      if (v === '1' || v === 'yes') return true;
    }
    return false;
  } catch {
    return true;
  }
}

function createGate(): AnalyticsGate {
  let pageChoice: Choice | null = null;
  let internalNow = false;
  let dntNow = true;
  try {
    internalNow = internalFlag();
    dntNow = dntFlag();
  } catch {
    internalNow = true;
  }

  const choice = (): Choice | null => {
    if (pageChoice) return pageChoice;
    try {
      const v = window.localStorage.getItem(CHOICE_KEY);
      return v === 'accept' || v === 'decline' ? v : null;
    } catch {
      return null;
    }
  };
  const canChoose = () => !internalNow && !dntNow;
  const mode = (): Mode => {
    if (internalNow) return 'off';
    if (dntNow) return 'anon';
    return choice() === 'accept' ? 'full' : 'anon';
  };
  // The loader listens for CHOICE_EVENT and puts the SDK in step; the gate only stores the choice.
  const set = (c: Choice) => {
    try {
      if ((c !== 'accept' && c !== 'decline') || !canChoose()) return;
      pageChoice = null;
      try {
        window.localStorage.setItem(CHOICE_KEY, c);
        if (window.localStorage.getItem(CHOICE_KEY) !== c) pageChoice = c;
      } catch {
        pageChoice = c; // storage refused: hold the choice for this page only
      }
      window.dispatchEvent(new CustomEvent(CHOICE_EVENT, { detail: { choice: c, mode: mode() } }));
    } catch {}
  };

  return { mode, choice, canChoose, needsBanner: () => canChoose() && !choice(), set };
}

/** The gate on docs.codeotter.io (created once), null on any other host and on the server. */
export function installGate(): AnalyticsGate | null {
  if (typeof window === 'undefined' || window.location.hostname !== DOCS_HOST) return null;
  if (!window.__coAnalytics) window.__coAnalytics = createGate();
  return window.__coAnalytics;
}

/** The installed gate, or null before it exists. */
export function getGate(): AnalyticsGate | null {
  return typeof window === 'undefined' ? null : (window.__coAnalytics ?? null);
}

// useSyncExternalStore plumbing for the banner and the sidebar button: one short string per gate state,
// "<canChoose 0|1><needsBanner 0|1><choice or ->". The server (and the first client render) sees SERVER_SNAPSHOT.
export const SERVER_SNAPSHOT = '00-';

export function snapshot(): string {
  const g = getGate();
  if (!g) return SERVER_SNAPSHOT;
  try {
    return `${g.canChoose() ? 1 : 0}${g.needsBanner() ? 1 : 0}${g.choice() ?? '-'}`;
  } catch {
    return SERVER_SNAPSHOT;
  }
}

export function subscribe(onChange: () => void): () => void {
  window.addEventListener(CHOICE_EVENT, onChange);
  return () => window.removeEventListener(CHOICE_EVENT, onChange);
}

export function requestReopen(): void {
  window.dispatchEvent(new CustomEvent(REOPEN_EVENT));
}

// Installed when the first client chunk that imports this file loads, before React hydrates.
installGate();
