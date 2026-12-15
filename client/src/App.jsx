import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "./api/client.js";
import IncidentList from "./components/IncidentList.jsx";
import MonitorDetails from "./components/MonitorDetails.jsx";
import MonitorForm from "./components/MonitorForm.jsx";
import MonitorList from "./components/MonitorList.jsx";
import StatCard from "./components/StatCard.jsx";

function getId(value) {
  return value?._id || value?.id;
}

export default function App() {
  const [monitors, setMonitors] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [incidentError, setIncidentError] = useState("");
  const [modal, setModal] = useState(null);
  const [selectedMonitor, setSelectedMonitor] = useState(null);
  const [checks, setChecks] = useState([]);
  const [checksLoading, setChecksLoading] = useState(false);
  const [checksError, setChecksError] = useState("");
  const [incidentTab, setIncidentTab] = useState("open");

  const refresh = useCallback(async ({ quiet = false } = {}) => {
    if (!quiet) setLoading(true);
    setError("");
    setIncidentError("");
    const [monitorResult, incidentResult] = await Promise.allSettled([
      api.getMonitors(),
      api.getIncidents(),
    ]);

    if (monitorResult.status === "fulfilled") {
      setMonitors(monitorResult.value);
    } else {
      setError(monitorResult.reason.message);
    }

    if (incidentResult.status === "fulfilled") {
      setIncidents(incidentResult.value);
    } else {
      setIncidentError(incidentResult.reason.message);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
    const timer = window.setInterval(() => refresh({ quiet: true }), 15000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const openIncidents = useMemo(
    () => incidents.filter((incident) => incident.status === "open"),
    [incidents],
  );
  const resolvedIncidents = useMemo(
    () => incidents.filter((incident) => incident.status === "recovered"),
    [incidents],
  );
  const healthyCount = monitors.filter((monitor) => monitor.active && monitor.lastStatus === "healthy").length;
  const failingCount = monitors.filter((monitor) => monitor.active && monitor.lastStatus === "failing").length;
  const visibleIncidents = incidentTab === "open" ? openIncidents : resolvedIncidents;

  async function saveMonitor(values) {
    if (modal?.monitor) {
      await api.updateMonitor(getId(modal.monitor), values);
    } else {
      await api.createMonitor(values);
    }
    setModal(null);
    await refresh({ quiet: true });
  }

  async function deleteMonitor(monitor) {
    if (!window.confirm(`Delete “${monitor.name}”? Its check history and incidents will be preserved.`)) {
      return;
    }
    try {
      await api.deleteMonitor(getId(monitor));
      setSelectedMonitor(null);
      await refresh({ quiet: true });
    } catch (deleteError) {
      setError(deleteError.message);
    }
  }

  async function showDetails(monitor) {
    setSelectedMonitor(monitor);
    setChecks([]);
    setChecksError("");
    setChecksLoading(true);
    try {
      setChecks(await api.getChecks(getId(monitor)));
    } catch (historyError) {
      setChecksError(historyError.message);
    } finally {
      setChecksLoading(false);
    }
  }

  async function retryChecks() {
    if (!selectedMonitor) return;
    setChecksLoading(true);
    setChecksError("");
    try {
      setChecks(await api.getChecks(getId(selectedMonitor)));
    } catch (historyError) {
      setChecksError(historyError.message);
    } finally {
      setChecksLoading(false);
    }
  }

  function editMonitor(monitor) {
    setSelectedMonitor(null);
    setModal({ monitor });
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="WatchTime dashboard">
          <span className="brand__mark" aria-hidden="true"><span /></span>
          <span>watch<span>time</span></span>
        </a>
        <div className="sidebar__label">WORKSPACE</div>
        <nav className="sidebar__nav" aria-label="Main navigation">
          <a className="nav-link nav-link--active" href="#overview"><span aria-hidden="true">▦</span> Overview</a>
          <a className="nav-link" href="#monitors"><span aria-hidden="true">⌁</span> Monitors <span className="nav-link__count">{monitors.length}</span></a>
          <a className="nav-link" href="#incidents"><span aria-hidden="true">◷</span> Incidents <span className="nav-link__count">{openIncidents.length}</span></a>
        </nav>
        <div className="sidebar__bottom">
          <div className="connection-indicator"><span /> API connection</div>
          <p>Monitoring your services<br />one check at a time.</p>
        </div>
      </aside>

      <main className="main-content" id="overview">
        <header className="topbar">
          <div className="breadcrumbs"><span>Workspace</span><span className="breadcrumbs__slash">/</span><strong>Overview</strong></div>
          <div className="topbar__right">
            <span className="live-indicator"><span /> Live monitoring</span>
            <button type="button" className="avatar" aria-label="WatchTime workspace">W</button>
          </div>
        </header>

        <div className="page-content">
          <section className="welcome-row">
            <div>
              <span className="eyebrow">MONITORING OVERVIEW</span>
              <h1>Your services, at a glance.</h1>
              <p>Keep an eye on every endpoint and catch issues before your users do.</p>
            </div>
            <div className="welcome-row__actions">
              <button type="button" className="button button--quiet" onClick={() => refresh()} disabled={loading}>
                <span aria-hidden="true">↻</span> Refresh
              </button>
              <button type="button" className="button button--primary" onClick={() => setModal({ monitor: null })}>
                <span aria-hidden="true">＋</span> Add monitor
              </button>
            </div>
          </section>

          {error && <div className="banner-error" role="alert"><span>{error}</span><button type="button" onClick={() => refresh()}>Retry</button></div>}

          <section className="stats-grid" aria-label="Monitoring statistics">
            {loading ? (
              <div className="stats-loading"><span className="spinner" /> Loading monitoring data…</div>
            ) : (
              <>
                <StatCard label="Total monitors" value={monitors.length} note="Endpoints tracked" icon="⌁" />
                <StatCard label="Healthy" value={healthyCount} note="Responding normally" tone="good" icon="✓" />
                <StatCard label="Failing" value={failingCount} note={failingCount ? "Needs your attention" : "No active issues"} tone="bad" icon="!" />
                <StatCard label="Open incidents" value={openIncidents.length} note="Awaiting recovery" tone="warning" icon="◷" />
              </>
            )}
          </section>

          <section className="panel" id="monitors">
            <div className="panel__heading">
              <div className="section-heading">
                <div><span className="eyebrow">YOUR ENDPOINTS</span><h2>Monitors <span className="heading-count">{monitors.length}</span></h2></div>
              </div>
              <button type="button" className="text-button" onClick={() => setModal({ monitor: null })}>＋ Add monitor</button>
            </div>
            <div className="monitor-table-head">
              <span>MONITOR</span><span>STATUS</span><span>LAST CHECKED</span><span>RESPONSE</span><span aria-label="Actions" />
            </div>
            {loading ? <div className="loading-state"><span className="spinner" /> Loading monitors…</div> : (
              <MonitorList
                monitors={monitors}
                onOpen={showDetails}
                onEdit={(monitor) => setModal({ monitor })}
                onDelete={deleteMonitor}
              />
            )}
          </section>

          <section className="panel incidents-panel" id="incidents">
            <div className="panel__heading">
              <div className="section-heading">
                <div><span className="eyebrow">SERVICE EVENTS</span><h2>Incidents</h2></div>
              </div>
              <div className="segmented-control" role="tablist" aria-label="Incident status">
                <button type="button" role="tab" aria-selected={incidentTab === "open"} className={incidentTab === "open" ? "is-selected" : ""} onClick={() => setIncidentTab("open")}>Open <span>{openIncidents.length}</span></button>
                <button type="button" role="tab" aria-selected={incidentTab === "resolved"} className={incidentTab === "resolved" ? "is-selected" : ""} onClick={() => setIncidentTab("resolved")}>Resolved <span>{resolvedIncidents.length}</span></button>
              </div>
            </div>
            <IncidentList
              incidents={visibleIncidents}
              loading={loading}
              error={incidentError}
              onRetry={() => refresh({ quiet: true })}
            />
          </section>

          <footer className="page-footer"><span>WatchTime</span><span>Health checks every 60 seconds · All times shown in your local timezone</span></footer>
        </div>
      </main>

      {modal && <MonitorForm monitor={modal.monitor} onClose={() => setModal(null)} onSave={saveMonitor} />}
      {selectedMonitor && (
        <MonitorDetails
          monitor={selectedMonitor}
          checks={checks}
          loading={checksLoading}
          error={checksError}
          onClose={() => setSelectedMonitor(null)}
          onEdit={() => editMonitor(selectedMonitor)}
          onRetry={retryChecks}
        />
      )}
    </div>
  );
}
