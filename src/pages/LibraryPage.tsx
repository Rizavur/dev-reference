import { navigate } from '../app/routing';
import { TopicBadge } from '../app/TopicBadge';
import { PLANNED, TOPICS } from '../topics';

export function LibraryPage() {
  return (
    <div className="page">
      <header className="topic-head">
        <h1>Library</h1>
        <p className="lede">Quick-reference notes on the parts of software that are easy to forget.</p>
      </header>
      <ul className="library">
        {TOPICS.map((topic) => (
          <li key={topic.id}>
            <button type="button" className="topic-card" onClick={() => navigate(topic.id)}>
              <TopicBadge badge={topic.badge} />
              <h2 className="card-title">{topic.title}</h2>
              <span className="muted">{topic.summary}</span>
              <span className="meta">
                {topic.sections.length} sections · {topic.group}
              </span>
            </button>
          </li>
        ))}
        {PLANNED.map((name) => (
          <li key={name}>
            <div className="topic-card soon">
              <h2 className="card-title">{name}</h2>
              <span className="meta">Not written yet</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
