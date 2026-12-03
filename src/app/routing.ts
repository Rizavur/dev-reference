/**
 * Hash routing, so every page can be bookmarked and works on GitHub Pages
 * (which has no server-side routing):
 *   #          → Library (home)
 *   #search    → Search
 *   #<topicId> → a topic
 */
import { useSyncExternalStore } from 'react';

export const SEARCH_ROUTE = 'search';

const readRoute = (): string => decodeURIComponent(window.location.hash.slice(1));

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

/** The current route, re-rendering when the hash changes. */
export function useRoute(): string {
  return useSyncExternalStore(subscribe, readRoute);
}

export function navigate(route: string): void {
  window.location.hash = route;
}

/** DOM id of a section, shared by the page and every link to it. */
export const sectionDomId = (topicId: string, sectionId: string): string => `${topicId}-${sectionId}`;

const prefersReducedMotion = (): boolean =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Scroll a section into view once the page has rendered. */
export function scrollToSection(topicId: string, sectionId: string): void {
  requestAnimationFrame(() => {
    document.getElementById(sectionDomId(topicId, sectionId))?.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    });
  });
}
