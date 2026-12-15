import StatusBadge, { getMonitorStatus } from "./StatusBadge.jsx";

function formatTime(value) {
  if (!value) return "Not checked yet";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatResponseTime(value) {
  return Number.isFinite(value) ? `${value} ms` : "—";
}

export default function MonitorList({ monitors, onOpen, onEdit, onDelete }) {
  if (monitors.length === 0) {
    return (
      <div className="empty-state empty-state--compact">
        <span className="empty-state__symbol" aria-hidden="true">⌁</span>
        <strong>No monitors yet</strong>
        <p>Add your first API to start tracking its health.</p>
      </div>
    );
  }

  return (
    <div className="monitor-list">
      {monitors.map((monitor) => {
        const status = getMonitorStatus(monitor);
        const latest = monitor.latestCheck;
        return (
          <article className="monitor-row" key={monitor._id}>
            <button className="monitor-row__main" onClick={() => onOpen(monitor)} type="button">
              <span className={`monitor-row__indicator monitor-row__indicator--${status}`} />
              <span className="monitor-row__identity">
                <strong>{monitor.name}</strong>
                <span className="monitor-row__url">{monitor.url}</span>
              </span>
            </button>
            <div className="monitor-row__status"><StatusBadge status={status} /></div>
            <div className="monitor-row__checked">
              <span className="mobile-label">Last checked</span>
              {formatTime(latest?.checkedAt || monitor.lastCheckedAt)}
            </div>
            <div className="monitor-row__latency">
              <span className="mobile-label">Response</span>
              {formatResponseTime(latest?.responseTimeMs)}
            </div>
            <div className="monitor-row__actions">
              <button className="icon-button" type="button" aria-label={`Edit ${monitor.name}`} onClick={() => onEdit(monitor)}>Edit</button>
              <button className="icon-button icon-button--danger" type="button" aria-label={`Delete ${monitor.name}`} onClick={() => onDelete(monitor)}>Delete</button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
