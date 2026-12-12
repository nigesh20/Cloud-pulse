import { useState } from 'react';
import { Play, Square, Pencil, Trash2, Cpu, Globe, Tag } from 'lucide-react';

export function InstanceCard({
  instance,
  isBusy,
  onToggleStatus,
  onEdit,
  onDelete,
}) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const isRunning = instance.status === 'running';
  const dailyCost = (instance.hourlyRate * 24).toFixed(2);

  const handleConfirmDelete = async () => {
    await onDelete(instance._id);
    setConfirmingDelete(false);
  };

  return (
    <article className={`instance-card ${isRunning ? 'instance-card--running' : 'instance-card--stopped'}`}>
      <div className="instance-card__top">
        <div className="instance-card__title-wrap">
          <h3 className="instance-card__name" title={instance.name}>
            {instance.name}
          </h3>
          <span className={`status-pill ${isRunning ? 'status-pill--running' : 'status-pill--stopped'}`}>
            <span className="status-pill__dot" />
            {instance.status}
          </span>
        </div>

        <div className="instance-card__rate">
          <span className="instance-card__rate-value">${Number(instance.hourlyRate).toFixed(2)}</span>
          <span className="instance-card__rate-unit">/hr</span>
        </div>
      </div>

      <div className="instance-card__meta">
        <span className="meta-badge">
          <Cpu size={13} />
          {instance.gpuType}
        </span>
        <span className="meta-badge">
          <Globe size={13} />
          {instance.region}
        </span>
        <span className="meta-text">~${dailyCost}/day</span>
      </div>

      {Array.isArray(instance.tags) && instance.tags.length > 0 && (
        <div className="instance-card__tags">
          <Tag size={12} className="tags-icon" />
          {instance.tags.map((tag) => (
            <span key={tag} className="tag-chip">
              {tag}
            </span>
          ))}
        </div>
      )}

      <div className="instance-card__actions">
        <button
          type="button"
          className={`btn btn--sm ${isRunning ? 'btn--warning' : 'btn--success'}`}
          onClick={() => onToggleStatus(instance)}
          disabled={isBusy}
        >
          {isRunning ? <Square size={13} /> : <Play size={13} />}
          {isBusy ? 'Updating...' : isRunning ? 'Stop' : 'Start'}
        </button>

        <div className="instance-card__secondary-actions">
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => onEdit(instance)}
            disabled={isBusy}
            aria-label={`Edit ${instance.name}`}
          >
            <Pencil size={13} />
            Edit
          </button>

          {confirmingDelete ? (
            <div className="delete-confirm">
              <button
                type="button"
                className="btn btn--danger btn--sm"
                onClick={handleConfirmDelete}
                disabled={isBusy}
              >
                Confirm
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => setConfirmingDelete(false)}
                disabled={isBusy}
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn btn--ghost-danger btn--sm"
              onClick={() => setConfirmingDelete(true)}
              disabled={isBusy}
              aria-label={`Delete ${instance.name}`}
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
