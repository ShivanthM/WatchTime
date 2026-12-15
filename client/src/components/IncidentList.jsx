function formatDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export default function IncidentList({ incidents, loading, error, onRetry }) {
  if (loading) {
    return <div className="loading-state"><span className="spinner" /> Loading incidents…</div>;
  }
  if (error) {
    return <div className="inline-error" role="alert">{error} <button type="button" className="text-button" onClick={onRetry}>Try again</button></div>;
  }
  if (incidents.length === 0) {
    return <div className="empty-state empty-state--compact"><strong>Nothing to report</strong><p>No incidents in this view.</p></div>;
  }

  return (
    <div className="incident-list">
      {incidents.map((incident) => (
        <article className="incident-row" key={incident._id}>
          <span className={`incident-row__icon ${incident.status === "open" ? "is-open" : "is-resolved"}`} aria-hidden="true">
            {incident.status === "open" ? "!" : "✓"}
          </span>
          <div className="incident-row__body">
            <strong>{incident.monitorId?.name || "Monitor removed"}</strong>
            <span>{incident.monitorId?.url || "Historical incident retained"}</span>
            <small>{incident.lastFailureMessage || `${incident.failureCountAtOpen} consecutive failed checks`}</small>
          </div>
          <div className="incident-row__time">
            <span>{incident.status === "open" ? "Opened" : "Recovered"}</span>
            <time>{formatDate(incident.recoveredAt || incident.openedAt)}</time>
          </div>
        </article>
      ))}
    </div>
  );
}
