'use client';

import { useSyncExternalStore } from 'react';
import { SERVER_SNAPSHOT, requestReopen, snapshot, subscribe } from '@/lib/analytics-gate';

// COD-960: the way back to the analytics banner (the website keeps it in its footer; docs has none, so it sits in the
// sidebar footer, on desktop and in the mobile drawer). Absent when the visitor cannot choose: Do Not Track, ?internal=1.
export function AnalyticsReopen() {
  const snap = useSyncExternalStore(subscribe, snapshot, () => SERVER_SNAPSHOT);
  if (snap[0] !== '1') return null;
  return (
    <button
      type="button"
      data-analytics-reopen
      onClick={requestReopen}
      className="flex min-h-10 w-full items-center rounded-md px-2 text-left text-sm text-fd-muted-foreground transition-colors hover:bg-fd-accent hover:text-fd-accent-foreground focus-visible:outline-2 focus-visible:outline-fd-primary motion-reduce:transition-none"
    >
      Analytics choices
    </button>
  );
}
