import { Search, X } from 'lucide-react';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'running', label: 'Running' },
  { value: 'stopped', label: 'Stopped' },
];

const REGION_OPTIONS = [
  { value: 'all', label: 'All Regions' },
  { value: 'ap-south-1', label: 'ap-south-1 (Mumbai)' },
  { value: 'us-east-1', label: 'us-east-1 (N. Virginia)' },
  { value: 'eu-central-1', label: 'eu-central-1 (Frankfurt)' },
  { value: 'ap-southeast-1', label: 'ap-southeast-1 (Singapore)' },
];

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'rate_desc', label: 'Rate: High to Low' },
  { value: 'rate_asc', label: 'Rate: Low to High' },
];

export function FilterBar({ filters, onFilterChange, onReset }) {
  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.status !== 'all' ||
    filters.region !== 'all' ||
    filters.sort !== 'newest';

  return (
    <section className="filter-bar" aria-label="Filter Instances">
      <div className="filter-bar__search">
        <Search size={16} className="filter-bar__search-icon" />
        <input
          type="text"
          className="input filter-bar__input"
          placeholder="Search by name, GPU, or tag..."
          value={filters.search}
          onChange={(e) => onFilterChange('search', e.target.value)}
          aria-label="Search instances"
        />
        {filters.search && (
          <button
            type="button"
            className="filter-bar__clear-search"
            onClick={() => onFilterChange('search', '')}
            aria-label="Clear search"
          >
            <X size={14} />
          </button>
        )}
      </div>

      <div className="filter-bar__controls">
        <div className="status-pills" role="group" aria-label="Filter by status">
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className={`pill-btn ${filters.status === opt.value ? 'pill-btn--active' : ''}`}
              onClick={() => onFilterChange('status', opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <select
          className="select"
          value={filters.region}
          onChange={(e) => onFilterChange('region', e.target.value)}
          aria-label="Filter by region"
        >
          {REGION_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          className="select"
          value={filters.sort}
          onChange={(e) => onFilterChange('sort', e.target.value)}
          aria-label="Sort instances"
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        {hasActiveFilters && (
          <button type="button" className="btn btn--ghost btn--sm" onClick={onReset}>
            Reset
          </button>
        )}
      </div>
    </section>
  );
}
