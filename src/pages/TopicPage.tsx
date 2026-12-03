import { useEffect } from 'react';
import { navigate, scrollToSection, sectionDomId } from '../app/routing';
import { TopicBadge } from '../app/TopicBadge';
import { TOPICS } from '../topics';
import type { Topic } from '../topics/types';

const REPO = 'https://github.com/Rizavur/dev-reference/blob/main/src/topics';

interface TopicPageProps {
  topic: Topic;
  /** Called with the section currently on screen. */
  onSectionInView: (section: { topicId: string; sectionId: string }) => void;
}

export function TopicPage({ topic, onSectionInView }: TopicPageProps) {
  // Watch which section is on screen, to highlight it in the sidebar.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        const id = visible?.target.getAttribute('data-section');
        if (id) onSectionInView({ topicId: topic.id, sectionId: id });
      },
      { rootMargin: '-10% 0px -70% 0px' },
    );
    for (const section of topic.sections) {
      const element = document.getElementById(sectionDomId(topic.id, section.id));
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [topic, onSectionInView]);

  return (
    <article className="page">
      <button type="button" className="back" onClick={() => navigate('')}>
        <span aria-hidden="true">‹ </span>Library
      </button>
      <header className="topic-head topic-hero">
        <TopicBadge badge={topic.badge} size="lg" />
        <div>
          <p className="eyebrow">
            {topic.group} · {topic.sections.length} sections · Updated {topic.updated}
          </p>
          <h1>{topic.title}</h1>
        </div>
        <p className="lede">{topic.summary}</p>
      </header>

      <nav className="jump" aria-label="Sections">
        {topic.sections.map((section) => (
          <button type="button" key={section.id} onClick={() => scrollToSection(topic.id, section.id)}>
            {section.title}
          </button>
        ))}
      </nav>

      {topic.sections.map(({ id, title, summary, Content }) => {
        const domId = sectionDomId(topic.id, id);
        return (
          <section key={id} id={domId} data-section={id} className="section" aria-labelledby={`${domId}-title`}>
            <h2 id={`${domId}-title`}>{title}</h2>
            <p className="summary">{summary}</p>
            <Content />
          </section>
        );
      })}

      <TopicFooter topic={topic} />
    </article>
  );
}

/** Previous / next topic, and a link to the source on GitHub. */
function TopicFooter({ topic }: { topic: Topic }) {
  const index = TOPICS.findIndex((t) => t.id === topic.id);
  const previous = TOPICS[index - 1];
  const next = TOPICS[index + 1];
  return (
    <footer className="topic-footer">
      <nav className="prev-next" aria-label="More topics">
        {previous ? (
          <button type="button" className="pn prev" onClick={() => navigate(previous.id)}>
            <small>Previous</small>
            <span>‹ {previous.shortTitle ?? previous.title}</span>
          </button>
        ) : (
          <span />
        )}
        {next && (
          <button type="button" className="pn next" onClick={() => navigate(next.id)}>
            <small>Next</small>
            <span>{next.shortTitle ?? next.title} ›</span>
          </button>
        )}
      </nav>
      <a className="edit-link" href={`${REPO}/${topic.id}/index.tsx`} target="_blank" rel="noreferrer">
        View this topic’s source on GitHub
      </a>
    </footer>
  );
}
