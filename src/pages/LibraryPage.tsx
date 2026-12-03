/**
 * Home: every topic, grouped by area. On phones the groups are iOS-style inset lists;
 * on wider screens each group becomes a grid of cards.
 */
import { navigate } from '../app/routing';
import { TopicBadge } from '../app/TopicBadge';
import { PLANNED, TOPIC_GROUPS, TOPICS } from '../topics';

const SECTION_COUNT = TOPICS.reduce((sum, topic) => sum + topic.sections.length, 0);

export function LibraryPage() {
  return (
    <div className="page">
      <header className="hero">
        <h1>Dev Reference</h1>
        <p className="lede">
          Everyday analogies and hands-on demos for the parts of software that are easy to forget.
        </p>
        <dl className="hero-stats">
          <div>
            <dt>Topics</dt>
            <dd>{TOPICS.length}</dd>
          </div>
          <div>
            <dt>Sections</dt>
            <dd>{SECTION_COUNT}</dd>
          </div>
          <div>
            <dt>Areas</dt>
            <dd>{TOPIC_GROUPS.length}</dd>
          </div>
        </dl>
      </header>

      {TOPIC_GROUPS.map(([group, topics]) => (
        <section key={group} className="lib-group" aria-labelledby={`group-${group}`}>
          <h2 className="lib-group-title" id={`group-${group}`}>
            {group}
          </h2>
          <ul className="lib-list">
            {topics.map((topic) => (
              <li key={topic.id}>
                <button type="button" className="lib-item" onClick={() => navigate(topic.id)}>
                  <TopicBadge badge={topic.badge} size="md" />
                  <span className="lib-text">
                    <span className="lib-title">{topic.title}</span>
                    <span className="lib-summary">{topic.summary}</span>
                  </span>
                  <span className="chevron" aria-hidden="true">
                    ›
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {PLANNED.length > 0 && (
        <section className="lib-group" aria-labelledby="group-next">
          <h2 className="lib-group-title" id="group-next">
            Coming Next
          </h2>
          <ul className="coming">
            {PLANNED.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
