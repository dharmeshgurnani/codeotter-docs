import { source } from '@/lib/source';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { baseOptions } from '@/lib/layout.shared';
import { AnalyticsReopen } from '@/components/analytics-reopen';

export default function Layout({ children }: LayoutProps<'/docs'>) {
  return (
    <DocsLayout tree={source.getPageTree()} {...baseOptions()} sidebar={{ footer: <AnalyticsReopen /> }}>
      {children}
    </DocsLayout>
  );
}
