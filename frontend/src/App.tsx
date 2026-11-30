import { useEffect, useState } from 'react';

type Status = 'open' | 'blocked' | 'in_progress' | 'done';
type Task = {
  id: string;
  title: string;
  status: Status;
  priority: number;
  assigneeEmail: string;
  createdAt: string;
  projectName: string;
};
type TaskResponse = { items: Task[]; total: number; page: number; pageSize: number };

const statusLabels: Record<Status, string> = {
  open: 'Open',
  blocked: 'Blocked',
  in_progress: 'In progress',
  done: 'Done',
};
const challengeDate = '2026-10-09';

function App() {
  const [status, setStatus] = useState<Status>('blocked');
  const [date, setDate] = useState(challengeDate);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<TaskResponse | null>(null);
  const [elapsed, setElapsed] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const startedAt = performance.now();
    setLoading(true);
    setError(null);

    const query = new URLSearchParams({
      status,
      date,
      page: String(page),
      pageSize: '50',
    });

    fetch(`/api/tasks?${query}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) {
          const errorText = await response.text();
          const body: unknown = errorText ? JSON.parse(errorText) : null;
          const message = typeof body === 'object' && body !== null && 'message' in body
            && typeof body.message === 'string'
            ? body.message
            : errorText || `Request failed (${response.status})`;
          throw new Error(message);
        }
        return response.json() as Promise<TaskResponse>;
      })
      .then((data) => {
        setResult(data);
        setElapsed(Math.round(performance.now() - startedAt));
      })
      .catch((requestError: unknown) => {
        if (requestError instanceof DOMException && requestError.name === 'AbortError') return;
        setError(requestError instanceof Error ? requestError.message : 'The task list could not be loaded.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [status, date, page]);

  const pageCount = result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1;

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="CompileFox home">compilefox<span>.</span></a>
        <span className="workspace">OPERATIONS / TASKS</span>
        <div className="profile"><span className="profile-dot" /> TEAM WORKSPACE</div>
      </header>

      <section className="page-heading">
        <div>
          <p className="eyebrow">WORK QUEUE / DAILY VIEW</p>
          <h1>Tasks</h1>
          <p className="lede">A clear view of what needs the team’s attention.</p>
        </div>
        <div className="date-mark"><span>LOCAL SNAPSHOT</span><strong>{date}</strong></div>
      </section>

      <section className="toolbar" aria-label="Task filters">
        <label>
          <span>Status</span>
          <select value={status} onChange={(event) => { setStatus(event.target.value as Status); setPage(1); }}>
            {Object.entries(statusLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <label>
          <span>Created on</span>
          <input type="date" value={date} onChange={(event) => { setDate(event.target.value); setPage(1); }} />
        </label>
        <div className="load-state" aria-live="polite">
          {loading ? 'Loading tasks…' : error ? 'Request failed' : elapsed === null ? 'Waiting for API' : `Loaded in ${elapsed} ms`}
        </div>
      </section>

      <section className="list-panel" aria-label="Task results">
        <div className="list-heading">
          <div>
            <p className="eyebrow">FILTERED RESULTS</p>
            <h2>{result ? `${result.total.toLocaleString()} tasks` : 'Task queue'}</h2>
          </div>
          <span className="selection">{statusLabels[status].toUpperCase()} · {date}</span>
        </div>

        {error && <p className="error-message" role="alert">{error}. Check that PostgreSQL and the API are running.</p>}
        {!error && result?.items.length === 0 && <p className="empty-message">No tasks match these filters.</p>}

        {result && result.items.length > 0 && (
          <>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr><th>Task</th><th>Project</th><th>Assignee</th><th>Priority</th><th>Created</th></tr>
                </thead>
                <tbody>
                  {result.items.map((task) => (
                    <tr key={task.id}>
                      <td><span className={`status-dot status-${task.status}`} />{task.title}</td>
                      <td>{task.projectName}</td>
                      <td>{task.assigneeEmail}</td>
                      <td><span className={`priority priority-${task.priority}`}>P{task.priority}</span></td>
                      <td>{new Date(task.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <span>Page {page} of {pageCount} · Showing {result.items.length} of {result.total.toLocaleString()}</span>
              <div>
                <button type="button" disabled={page <= 1 || loading} onClick={() => setPage(page - 1)}>Previous</button>
                <button type="button" disabled={page >= pageCount || loading} onClick={() => setPage(page + 1)}>Next</button>
              </div>
            </div>
          </>
        )}
      </section>
      <footer>Task data is local sample data. Query timing is a measurement, not a target by itself.</footer>
    </main>
  );
}

export default App;
