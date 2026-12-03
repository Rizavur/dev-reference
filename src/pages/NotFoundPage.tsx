import { navigate } from '../app/routing';

export function NotFoundPage() {
  return (
    <div className="page">
      <header className="topic-head">
        <h1>Page Not Found</h1>
        <p className="lede">There’s no topic at this address yet.</p>
      </header>
      <button type="button" className="prominent" onClick={() => navigate('')}>
        Go to Library
      </button>
    </div>
  );
}
