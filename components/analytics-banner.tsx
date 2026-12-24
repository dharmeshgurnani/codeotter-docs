'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { REOPEN_EVENT, SERVER_SNAPSHOT, getGate, snapshot, subscribe, type Choice } from '@/lib/analytics-gate';

// COD-960: the analytics choice banner (the website's, COD-959, for docs.codeotter.io). It shows when the gate
// (window.__coAnalytics, lib/analytics-gate.ts) says the visitor can choose and has not, or when the sidebar's
// "Analytics choices" button reopens it. It is `hidden` in the HTML so a returning visitor never sees a flash, and
// it is position:fixed so showing it moves nothing. Accept and Decline share ONE class string on purpose: neither is
// the primary action. The Decline sentence is the website's (COD-1082): after a Decline PostHog's server still gives
// the visit an ID that changes every day, so the copy never says "no stored identifier" or "no identifier". Keep the
// copy short: on a phone the banner covers the first screen (it was 27% of a 375x812 view at five sentences), and the
// Privacy link carries the detail.
const LABELS: Record<Choice, string> = { accept: 'Accepted', decline: 'Declined' };

const BUTTON =
  'min-h-11 flex-1 rounded-sm border border-fd-border bg-fd-secondary px-5 text-sm leading-none font-medium text-fd-foreground ' +
  'transition-colors hover:bg-fd-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fd-primary ' +
  'aria-[current=true]:border-fd-foreground md:min-w-26 md:flex-none motion-reduce:transition-none';

export function AnalyticsBanner() {
  const snap = useSyncExternalStore(subscribe, snapshot, () => SERVER_SNAPSHOT);
  const [opened, setOpened] = useState(false); // the visitor reopened the banner from the sidebar button
  const [answered, setAnswered] = useState(false); // chosen on this page: a stale needsBanner() must not bring it back
  const [status, setStatus] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const fromReopen = useRef(false); // a choice made on a reopened banner returns focus to the sidebar button
  const focusOnShow = useRef(false);

  const can = snap[0] === '1';
  const needs = snap[1] === '1';
  const choice = snap.slice(2);
  const show = can && (opened || (needs && !answered));
  const current = show && (choice === 'accept' || choice === 'decline') ? LABELS[choice] : null;

  useEffect(() => {
    const onReopen = () => {
      fromReopen.current = true;
      focusOnShow.current = true;
      setStatus('');
      setOpened(true);
    };
    window.addEventListener(REOPEN_EVENT, onReopen);
    return () => window.removeEventListener(REOPEN_EVENT, onReopen);
  }, []);

  // While the banner shows the page keeps its height free at the bottom (global.css reads the variable and the class),
  // so the last lines scroll above it, and the sticky sidebar and the mobile drawer end at its top edge. The banner is
  // fixed, so the page content does not move. It is z-50, above the mobile drawer and its overlay (both z-40).
  useEffect(() => {
    const el = ref.current;
    if (!show || !el) return;
    const root = document.documentElement;
    const reserve = () => root.style.setProperty('--analytics-banner-h', `${el.offsetHeight}px`);
    reserve();
    root.classList.add('analytics-banner-open');
    window.addEventListener('resize', reserve);
    return () => {
      window.removeEventListener('resize', reserve);
      root.classList.remove('analytics-banner-open');
      root.style.removeProperty('--analytics-banner-h');
    };
  }, [show, current]);

  // A reopened banner takes focus once it is on screen; nothing is focused on load.
  useEffect(() => {
    if (show && focusOnShow.current) {
      focusOnShow.current = false;
      ref.current?.focus({ preventScroll: true });
    }
  }, [show]);

  function choose(c: Choice) {
    const gate = getGate();
    if (!gate) return;
    gate.set(c);
    setAnswered(true);
    setOpened(false);
    setStatus(`Analytics: ${c === 'accept' ? 'accepted' : 'declined'}`);
    if (fromReopen.current) {
      fromReopen.current = false;
      const buttons = Array.from(document.querySelectorAll<HTMLElement>('[data-analytics-reopen]'));
      buttons.find((b) => b.offsetParent !== null)?.focus();
    }
  }

  return (
    <>
      <div
        ref={ref}
        id="analytics-banner"
        role="region"
        aria-label="Analytics choice"
        data-nosnippet
        tabIndex={-1}
        hidden={!show}
        className="fixed inset-x-0 bottom-0 z-50 border-t border-fd-border bg-fd-background text-[13px] leading-[1.45] text-fd-foreground focus-visible:-outline-offset-3 focus-visible:outline-2 focus-visible:outline-fd-primary"
      >
        <div className="mx-auto flex max-w-[1240px] flex-col gap-2 px-4 py-2.5 md:flex-row md:items-center md:justify-between md:gap-8 md:px-6 md:py-3.5">
          <div>
            <p className="m-0">
              <strong className="font-semibold">Analytics on docs.codeotter.io.</strong> PostHog measures visits (pages,
              clicks, device, country). Accept lets it remember your browser with a first-party cookie. Decline: no
              cookie; the visit may still be counted anonymously, with an ID that changes every day.{' '}
              <a
                className="underline underline-offset-2 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fd-primary"
                href="https://codeotter.io/legal/privacy/"
              >
                Privacy
              </a>
            </p>
            <p className="mt-1.5 mb-0 font-semibold" data-analytics-current hidden={!current}>
              {current ? `Your choice: ${current}` : ''}
            </p>
          </div>
          <div className="flex flex-none gap-3">
            {(['accept', 'decline'] as const).map((c) => (
              <button
                key={c}
                type="button"
                className={BUTTON}
                data-analytics-choice={c}
                aria-current={current && choice === c ? 'true' : undefined}
                onClick={() => choose(c)}
              >
                {c === 'accept' ? 'Accept' : 'Decline'}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div id="analytics-status" className="sr-only" role="status" aria-live="polite">
        {status}
      </div>
    </>
  );
}
