import { Activity, DollarSign, Calendar, TrendingUp } from 'lucide-react';

const formatCurrency = (val) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val || 0);

export function StatsBar({ summary, loading }) {
  const cards = [
    {
      label: 'Active Instances',
      value: `${summary.activeCount} / ${summary.totalInstances}`,
      subtext: `${summary.stoppedCount} stopped`,
      icon: Activity,
      accent: 'emerald',
    },
    {
      label: 'Hourly Burn Rate',
      value: `${formatCurrency(summary.activeHourlyRate)}/hr`,
      subtext: 'Live active compute',
      icon: DollarSign,
      accent: 'blue',
    },
    {
      label: 'Projected 24h Cost',
      value: formatCurrency(summary.projectedDailyCost),
      subtext: 'At current active rate',
      icon: TrendingUp,
      accent: 'amber',
    },
    {
      label: 'Projected 30d Cost',
      value: formatCurrency(summary.projectedMonthlyCost),
      subtext: '720h monthly estimate',
      icon: Calendar,
      accent: 'violet',
    },
  ];

  return (
    <section className="stats-grid" aria-label="Cost and Quota Summary">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div key={card.label} className={`stat-card stat-card--${card.accent}`}>
            <div className="stat-card__header">
              <span className="stat-card__label">{card.label}</span>
              <span className="stat-card__icon">
                <Icon size={16} />
              </span>
            </div>
            {loading ? (
              <div className="skeleton skeleton--stat" />
            ) : (
              <>
                <div className="stat-card__value">{card.value}</div>
                <div className="stat-card__subtext">{card.subtext}</div>
              </>
            )}
          </div>
        );
      })}
    </section>
  );
}
