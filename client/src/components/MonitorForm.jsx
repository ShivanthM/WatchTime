import { useEffect, useState } from "react";

const initialValues = {
  name: "",
  url: "",
  intervalSeconds: 60,
  timeoutMs: 10000,
  failureThreshold: 3,
};

function validate(values) {
  const errors = {};
  if (!values.name.trim()) errors.name = "Give this monitor a name.";
  if (!values.url.trim()) {
    errors.url = "Enter the URL to check.";
  } else {
    try {
      const url = new URL(values.url);
      if (!["http:", "https:"].includes(url.protocol)) {
        errors.url = "Use an HTTP or HTTPS URL.";
      } else if (url.username || url.password) {
        errors.url = "URLs with embedded credentials are not allowed.";
      }
    } catch {
      errors.url = "Enter a valid URL, such as https://api.example.com/health.";
    }
  }
  if (!Number.isInteger(Number(values.intervalSeconds)) || values.intervalSeconds < 10 || values.intervalSeconds > 86400) {
    errors.intervalSeconds = "Use a value from 10 to 86400 seconds.";
  }
  if (!Number.isInteger(Number(values.timeoutMs)) || values.timeoutMs < 100 || values.timeoutMs > 120000) {
    errors.timeoutMs = "Use a value from 100 to 120000 milliseconds.";
  }
  if (!Number.isInteger(Number(values.failureThreshold)) || values.failureThreshold < 1 || values.failureThreshold > 20) {
    errors.failureThreshold = "Use a value from 1 to 20 failures.";
  }
  return errors;
}

export default function MonitorForm({ monitor, onClose, onSave }) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    if (monitor) {
      setValues({
        name: monitor.name,
        url: monitor.url,
        active: monitor.active,
        intervalSeconds: monitor.intervalSeconds,
        timeoutMs: monitor.timeoutMs,
        failureThreshold: monitor.failureThreshold,
      });
    } else {
      setValues(initialValues);
    }
  }, [monitor]);

  function update(event) {
    const { name, value, type, checked } = event.target;
    setValues((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  }

  async function submit(event) {
    event.preventDefault();
    const nextErrors = validate(values);
    setErrors(nextErrors);
    setSubmitError("");
    if (Object.keys(nextErrors).length) return;

    setSaving(true);
    try {
      await onSave({
        name: values.name.trim(),
        url: values.url.trim(),
        intervalSeconds: Number(values.intervalSeconds),
        timeoutMs: Number(values.timeoutMs),
        failureThreshold: Number(values.failureThreshold),
        ...(monitor ? { active: Boolean(values.active) } : {}),
      });
    } catch (error) {
      setSubmitError(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !saving) onClose();
    }}>
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="monitor-form-title">
        <div className="modal__heading">
          <div>
            <span className="eyebrow">{monitor ? "MONITOR SETTINGS" : "NEW MONITOR"}</span>
            <h2 id="monitor-form-title">{monitor ? "Edit monitor" : "Add an API monitor"}</h2>
          </div>
          <button type="button" className="icon-button" aria-label="Close form" onClick={onClose}>Close</button>
        </div>
        <form className="form" onSubmit={submit} noValidate>
          <label className="field">
            <span>Monitor name</span>
            <input name="name" value={values.name} onChange={update} placeholder="Payments API" maxLength="120" autoFocus aria-invalid={Boolean(errors.name)} />
            {errors.name && <span className="field__error">{errors.name}</span>}
          </label>
          <label className="field">
            <span>Health check URL</span>
            <input name="url" type="url" value={values.url} onChange={update} placeholder="https://api.example.com/health" maxLength="2048" aria-invalid={Boolean(errors.url)} />
            {errors.url && <span className="field__error">{errors.url}</span>}
            <small>Only HTTP and HTTPS URLs are accepted. Private and local addresses are blocked.</small>
          </label>
          <div className="form__grid">
            <label className="field">
              <span>Check interval (seconds)</span>
              <input name="intervalSeconds" type="number" min="10" max="86400" value={values.intervalSeconds} onChange={update} aria-invalid={Boolean(errors.intervalSeconds)} />
              {errors.intervalSeconds && <span className="field__error">{errors.intervalSeconds}</span>}
            </label>
            <label className="field">
              <span>Timeout (milliseconds)</span>
              <input name="timeoutMs" type="number" min="100" max="120000" value={values.timeoutMs} onChange={update} aria-invalid={Boolean(errors.timeoutMs)} />
              {errors.timeoutMs && <span className="field__error">{errors.timeoutMs}</span>}
            </label>
          </div>
          <label className="field">
            <span>Failures before an incident</span>
            <input name="failureThreshold" type="number" min="1" max="20" value={values.failureThreshold} onChange={update} aria-invalid={Boolean(errors.failureThreshold)} />
            {errors.failureThreshold && <span className="field__error">{errors.failureThreshold}</span>}
          </label>
          {monitor && (
            <label className="toggle-field">
              <input name="active" type="checkbox" checked={Boolean(values.active)} onChange={update} />
              <span>Monitoring enabled</span>
            </label>
          )}
          {submitError && <p className="form__error" role="alert">{submitError}</p>}
          <div className="modal__actions">
            <button type="button" className="button button--quiet" onClick={onClose} disabled={saving}>Cancel</button>
            <button type="submit" className="button button--primary" disabled={saving}>{saving ? "Saving…" : monitor ? "Save changes" : "Create monitor"}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
