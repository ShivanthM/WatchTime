async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(path, {
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error("Could not reach WatchTime. Check that the backend is running.");
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const payload = await response.json();
      message = payload.error?.message || payload.message || message;
    } catch {
      // Keep the useful HTTP status when an error response is not JSON.
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return null;
  }
  return response.json();
}

export const api = {
  async getMonitors() {
    const data = await request("/api/monitors");
    return data.monitors;
  },
  async getChecks(monitorId) {
    const data = await request(`/api/monitors/${encodeURIComponent(monitorId)}/checks`);
    return data.checks;
  },
  async getIncidents(status) {
    const query = status ? `?status=${encodeURIComponent(status)}` : "";
    const data = await request(`/api/incidents${query}`);
    return data.incidents;
  },
  createMonitor(values) {
    return request("/api/monitors", {
      method: "POST",
      body: JSON.stringify(values),
    });
  },
  updateMonitor(monitorId, values) {
    return request(`/api/monitors/${encodeURIComponent(monitorId)}`, {
      method: "PATCH",
      body: JSON.stringify(values),
    });
  },
  deleteMonitor(monitorId) {
    return request(`/api/monitors/${encodeURIComponent(monitorId)}`, {
      method: "DELETE",
    });
  },
};
