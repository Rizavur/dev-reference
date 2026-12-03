import { useEffect } from 'react';
import { navigate, scrollToSection, sectionDomId } from '../app/routing';
import type { Topic } from '../topics/types';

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
      <header className="topic-head">
        <p className="eyebrow">
          {topic.group} · Updated {topic.updated}
        </p>
        <h1>{topic.title}</h1>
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
    </article>
  );
}
