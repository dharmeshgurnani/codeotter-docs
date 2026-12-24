import defaultMdxComponents from 'fumadocs-ui/mdx';
import { Accordion, Accordions } from 'fumadocs-ui/components/accordion';
import { File, Files, Folder } from 'fumadocs-ui/components/files';
import { Step, Steps } from 'fumadocs-ui/components/steps';
import { Tab, Tabs } from 'fumadocs-ui/components/tabs';
import type { MDXComponents } from 'mdx/types';
import type { ImgHTMLAttributes } from 'react';

// Contributors write pages in the product repo's docs/ folder. Keep this list in sync with
// COMPONENTS in .github/scripts/docs-check/check-docs.mjs there.
export function getMDXComponents(components?: MDXComponents) {
  return {
    ...defaultMdxComponents,
    Accordion,
    Accordions,
    File,
    Files,
    Folder,
    Step,
    Steps,
    Tab,
    Tabs,
    ...components,
  } satisfies MDXComponents;
}

export const useMDXComponents = getMDXComponents;

// The first content image is usually the page's largest paint: load it eagerly at high priority and leave the
// rest lazy. Call once per page render, so each page counts its own images.
export function eagerFirstImage() {
  let first = true;
  return function img(props: ImgHTMLAttributes<HTMLImageElement>) {
    const priority = first ? ({ loading: 'eager', fetchPriority: 'high' } as const) : {};
    first = false;
    return <defaultMdxComponents.img {...props} {...priority} />;
  };
}

declare global {
  type MDXProvidedComponents = ReturnType<typeof getMDXComponents>;
}
