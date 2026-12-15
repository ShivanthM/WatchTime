export default function StatCard({ label, value, note, tone = "neutral", icon }) {
  return (
    <article className={`stat-card stat-card--${tone}`}>
      <div className="stat-card__top">
        <span className="stat-card__label">{label}</span>
        <span className="stat-card__icon" aria-hidden="true">{icon}</span>
      </div>
      <strong className="stat-card__value">{value}</strong>
      <span className="stat-card__note">{note}</span>
    </article>
  );
}
