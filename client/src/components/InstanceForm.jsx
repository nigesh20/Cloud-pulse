import { useState, useEffect } from 'react';
import { X, AlertCircle } from 'lucide-react';

const GPU_OPTIONS = [
  { value: 'NVIDIA A100', suggestedRate: 2.89 },
  { value: 'NVIDIA H100', suggestedRate: 4.5 },
  { value: 'NVIDIA L40S', suggestedRate: 1.95 },
  { value: 'NVIDIA T4', suggestedRate: 0.55 },
  { value: 'CPU-Only', suggestedRate: 0.12 },
];

const REGION_OPTIONS = [
  'ap-south-1',
  'us-east-1',
  'eu-central-1',
  'ap-southeast-1',
];

export function InstanceForm({ isOpen, editingInstance, onClose, onSubmit }) {
  const [formData, setFormData] = useState({
    name: '',
    gpuType: 'NVIDIA A100',
    region: 'ap-south-1',
    hourlyRate: '2.89',
    status: 'running',
    tags: '',
  });
  const [clientErrors, setClientErrors] = useState({});
  const [serverErrors, setServerErrors] = useState([]);
  const [serverMessage, setServerMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editingInstance) {
      setFormData({
        name: editingInstance.name || '',
        gpuType: editingInstance.gpuType || 'NVIDIA A100',
        region: editingInstance.region || 'ap-south-1',
        hourlyRate: String(editingInstance.hourlyRate ?? ''),
        status: editingInstance.status || 'running',
        tags: Array.isArray(editingInstance.tags) ? editingInstance.tags.join(', ') : '',
      });
    } else {
      setFormData({
        name: '',
        gpuType: 'NVIDIA A100',
        region: 'ap-south-1',
        hourlyRate: '2.89',
        status: 'running',
        tags: '',
      });
    }
    setClientErrors({});
    setServerErrors([]);
    setServerMessage('');
  }, [editingInstance, isOpen]);

  if (!isOpen) return null;

  const validateClient = () => {
    const errs = {};
    const trimmedName = formData.name.trim();
    if (!trimmedName) {
      errs.name = 'Instance name is required.';
    } else if (trimmedName.length < 2) {
      errs.name = 'Instance name must be at least 2 characters.';
    }

    const rate = Number(formData.hourlyRate);
    if (formData.hourlyRate === '' || Number.isNaN(rate)) {
      errs.hourlyRate = 'Hourly rate must be a valid number.';
    } else if (rate < 0.01 || rate > 100) {
      errs.hourlyRate = 'Hourly rate must be between $0.01 and $100.00.';
    }

    if (!GPU_OPTIONS.some((g) => g.value === formData.gpuType)) {
      errs.gpuType = 'Please select a valid GPU type.';
    }

    if (!REGION_OPTIONS.includes(formData.region)) {
      errs.region = 'Please select a valid region.';
    }

    setClientErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleGpuChange = (gpuType) => {
    const match = GPU_OPTIONS.find((g) => g.value === gpuType);
    setFormData((prev) => ({
      ...prev,
      gpuType,
      hourlyRate: !editingInstance && match ? String(match.suggestedRate) : prev.hourlyRate,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerErrors([]);
    setServerMessage('');

    if (!validateClient()) return;

    const payload = {
      name: formData.name.trim(),
      gpuType: formData.gpuType,
      region: formData.region,
      hourlyRate: Number(formData.hourlyRate),
      status: formData.status,
      tags: formData.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    };

    setSubmitting(true);
    try {
      await onSubmit(payload, editingInstance?._id);
      onClose();
    } catch (err) {
      setServerMessage(err.message || 'Failed to save instance.');
      setServerErrors(Array.isArray(err.errors) ? err.errors : []);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="instance-form-title">
      <div className="modal">
        <div className="modal__header">
          <h2 id="instance-form-title" className="modal__title">
            {editingInstance ? 'Edit Compute Instance' : 'Register Compute Instance'}
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="form" noValidate>
          {(serverMessage || serverErrors.length > 0) && (
            <div className="alert alert--error" role="alert">
              <AlertCircle size={16} />
              <div>
                <strong>{serverMessage}</strong>
                {serverErrors.length > 0 && (
                  <ul className="alert__list">
                    {serverErrors.map((err, idx) => (
                      <li key={idx}>
                        {err.field ? `${err.field}: ` : ''}
                        {err.message}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          <div className="form__group">
            <label htmlFor="instance-name" className="form__label">
              Instance Name <span className="required">*</span>
            </label>
            <input
              id="instance-name"
              type="text"
              className={`input ${clientErrors.name ? 'input--error' : ''}`}
              placeholder="e.g. llm-finetune-node-01"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
            {clientErrors.name && <span className="form__error">{clientErrors.name}</span>}
          </div>

          <div className="form__row">
            <div className="form__group">
              <label htmlFor="instance-gpu" className="form__label">
                GPU / Compute Type <span className="required">*</span>
              </label>
              <select
                id="instance-gpu"
                className="select select--full"
                value={formData.gpuType}
                onChange={(e) => handleGpuChange(e.target.value)}
              >
                {GPU_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.value}
                  </option>
                ))}
              </select>
              {clientErrors.gpuType && <span className="form__error">{clientErrors.gpuType}</span>}
            </div>

            <div className="form__group">
              <label htmlFor="instance-region" className="form__label">
                Region <span className="required">*</span>
              </label>
              <select
                id="instance-region"
                className="select select--full"
                value={formData.region}
                onChange={(e) => setFormData({ ...formData, region: e.target.value })}
              >
                {REGION_OPTIONS.map((region) => (
                  <option key={region} value={region}>
                    {region}
                  </option>
                ))}
              </select>
              {clientErrors.region && <span className="form__error">{clientErrors.region}</span>}
            </div>
          </div>

          <div className="form__row">
            <div className="form__group">
              <label htmlFor="instance-rate" className="form__label">
                Hourly Rate ($/hr) <span className="required">*</span>
              </label>
              <input
                id="instance-rate"
                type="number"
                step="0.01"
                min="0.01"
                max="100"
                className={`input ${clientErrors.hourlyRate ? 'input--error' : ''}`}
                value={formData.hourlyRate}
                onChange={(e) => setFormData({ ...formData, hourlyRate: e.target.value })}
              />
              {clientErrors.hourlyRate && (
                <span className="form__error">{clientErrors.hourlyRate}</span>
              )}
            </div>

            <div className="form__group">
              <label htmlFor="instance-status" className="form__label">
                Initial Status
              </label>
              <select
                id="instance-status"
                className="select select--full"
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              >
                <option value="running">running</option>
                <option value="stopped">stopped</option>
              </select>
            </div>
          </div>

          <div className="form__group">
            <label htmlFor="instance-tags" className="form__label">
              Tags (comma-separated)
            </label>
            <input
              id="instance-tags"
              type="text"
              className="input"
              placeholder="e.g. ml-training, pytorch, prod"
              value={formData.tags}
              onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
            />
          </div>

          <div className="modal__footer">
            <button type="button" className="btn btn--ghost" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn btn--primary" disabled={submitting}>
              {submitting
                ? 'Saving...'
                : editingInstance
                ? 'Save Changes'
                : 'Register Instance'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
