import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App.jsx";
import { api } from "../api/client.js";

vi.mock("../api/client.js", () => ({
  api: {
    getMonitors: vi.fn(),
    getIncidents: vi.fn(),
    getChecks: vi.fn(),
    createMonitor: vi.fn(),
    updateMonitor: vi.fn(),
    deleteMonitor: vi.fn(),
  },
}));

const monitor = {
  _id: "monitor-1",
  name: "Billing API",
  url: "https://billing.example.com/health",
  active: true,
  intervalSeconds: 60,
  timeoutMs: 10000,
  failureThreshold: 3,
  consecutiveFailures: 0,
  lastStatus: "healthy",
  latestCheck: {
    checkedAt: "2026-12-15T12:00:00.000Z",
    responseTimeMs: 88,
    success: true,
  },
};

beforeEach(() => {
  vi.clearAllMocks();
  api.getMonitors.mockResolvedValue([monitor]);
  api.getIncidents.mockResolvedValue([
    { _id: "incident-1", status: "open", monitorId: { name: "Billing API", url: monitor.url }, openedAt: "2026-12-15T12:00:00.000Z" },
  ]);
  api.getChecks.mockResolvedValue([
    { _id: "check-1", checkedAt: "2026-12-15T12:00:00.000Z", responseTimeMs: 88, success: true, statusCode: 200 },
  ]);
});
afterEach(cleanup);

describe("WatchTime dashboard", () => {
  it("shows loading state before real API data arrives", async () => {
    api.getMonitors.mockReturnValue(new Promise(() => {}));
    api.getIncidents.mockReturnValue(new Promise(() => {}));

    render(<App />);

    expect(screen.getByText("Loading monitoring data…")).toBeInTheDocument();
  });

  it("renders monitor metrics, status, response time, and incidents from API responses", async () => {
    render(<App />);

    expect(await screen.findAllByText("Billing API")).toHaveLength(2);
    expect(screen.getByText("88 ms")).toBeInTheDocument();
    expect(screen.getByText("Operational")).toBeInTheDocument();
    expect(screen.getByText("Open incidents")).toBeInTheDocument();
  });

  it("loads real check history when a monitor is opened", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click((await screen.findAllByText("Billing API"))[0]);

    expect(await screen.findByText("Check history")).toBeInTheDocument();
    expect(screen.getByText("200")).toBeInTheDocument();
    expect(api.getChecks).toHaveBeenCalledWith("monitor-1");
  });

  it("shows an empty state when the API has no monitors", async () => {
    api.getMonitors.mockResolvedValue([]);
    api.getIncidents.mockResolvedValue([]);
    render(<App />);

    expect(await screen.findByText("No monitors yet")).toBeInTheDocument();
    expect(screen.getByText("Nothing to report")).toBeInTheDocument();
  });

  it("shows API failures instead of substituting sample data", async () => {
    api.getMonitors.mockRejectedValue(new Error("Backend is unavailable"));
    api.getIncidents.mockResolvedValue([]);
    render(<App />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Backend is unavailable");
  });

  it("validates the monitor form before submitting", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click((await screen.findAllByRole("button", { name: /add monitor/i }))[0]);
    await user.click(screen.getByRole("button", { name: "Create monitor" }));

    expect(await screen.findByText("Give this monitor a name.")).toBeInTheDocument();
    expect(screen.getByText("Enter the URL to check.")).toBeInTheDocument();
    expect(api.createMonitor).not.toHaveBeenCalled();
  });

  it("asks for confirmation before deleting a monitor", async () => {
    const user = userEvent.setup();
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);
    render(<App />);
    await user.click((await screen.findAllByRole("button", { name: "Delete Billing API" }))[0]);

    expect(confirmSpy).toHaveBeenCalled();
    expect(api.deleteMonitor).not.toHaveBeenCalled();
    confirmSpy.mockRestore();
  });
});
