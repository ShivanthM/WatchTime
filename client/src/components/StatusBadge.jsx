export function getMonitorStatus(monitor) {
  if (!monitor.active) return "paused";
  if (monitor.lastStatus === "healthy") return "healthy";
  if (monitor.lastStatus === "failing") return "failing";
  return "pending";
}

export default function StatusBadge({ status }) {
  const labels = {
    healthy: "Operational",
    failing: "Failing",
    paused: "Paused",
    pending: "Awaiting check",
  };
  return (
    <span className={`status-badge status-badge--${status}`}>
      <span className="status-badge__dot" />
      {labels[status] || status}
    </span>
  );
}
