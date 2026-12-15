import StatusBadge, { getMonitorStatus } from "./StatusBadge.jsx";

function formatDate(value) {
  if (!value) return "Not checked yet";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "medium",
  }).format(new Date(value));
}

export default function MonitorDetails({ monitor, checks, loading, error, onClose, onEdit }) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="modal modal--wide" role="dialog" aria-modal="true" aria-labelledby="details-title">
        <div className="modal__heading">
          <div>
            <span className="eyebrow">MONITOR DETAILS</span>
            <h2 id="details-title">{monitor.name}</h2>
            <p className="details__url">{monitor.url}</p>
          </div>
          <button type="button" className="icon-button" aria-label="Close details" onClick={onClose}>Close</button>
        </div>
        <div className="details__summary">
          <StatusBadge status={getMonitorStatus(monitor)} />
          <span>Every {monitor.intervalSeconds} seconds</span>
          <span>{monitor.consecutiveFailures || 0} consecutive failures</span>
          <button className="button button--quiet button--small" type="button" onClick={onEdit}>Edit settings</button>
        </div>
        <div className="section-heading section-heading--inside">
          <div><span className="eyebrow">RECENT ACTIVITY</span><h3>Check history</h3></div>
          <span className="muted">{checks.length} checks</span>
        </div>
        {error ? <div className="inline-error" role="alert">{error}</div> : loading ? (
          <div className="loading-state"><span className="spinner" /> Loading check history…</div>
        ) : checks.length === 0 ? (
          <div className="empty-state empty-state--compact"><strong>No checks recorded yet</strong><p>History will appear after the first health check.</p></div>
        ) : (
          <div className="history-list">
            {checks.map((check) => (
              <div className="history-row" key={check._id}>
                <span className={`history-row__dot ${check.success ? "is-good" : "is-bad"}`} />
                <span className="history-row__date">{formatDate(check.checkedAt)}</span>
                <span className={check.success ? "text-good" : "text-bad"}>{check.statusCode || check.failureCategory || "Failed"}</span>
                <strong>{check.responseTimeMs} ms</strong>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
