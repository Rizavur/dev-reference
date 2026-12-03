import type { ComponentType } from 'react';

/** One section of a topic page. */
export interface Section {
  /** Unique within its topic; used for the in-page anchor. */
  id: string;
  title: string;
  /** One line shown under the section title and in search results. */
  summary: string;
  /** Extra words people might search for. */
  keywords: string;
  /** The section body. A component, so it may use hooks. */
  Content: ComponentType;
}

/** A topic in the library, such as "JWT, JWS & JWE". */
export interface Topic {
  /** Used in the URL: #<id>. Letters, digits and hyphens only. */
  id: string;
  title: string;
  /** Optional shorter name for the sidebar, where long titles would wrap. */
  shortTitle?: string;
  /** The small coloured square in the sidebar and library. */
  badge: { text: string; color: string };
  /** Sidebar group heading, such as "Security". */
  group: string;
  summary: string;
  /** Shown under the title, such as "December 2026". */
  updated: string;
  sections: readonly Section[];
}
