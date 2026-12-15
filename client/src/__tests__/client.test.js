import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "../api/client.js";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("API client", () => {
  it("requests real incidents with an encoded status filter", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ incidents: [{ _id: "incident-1" }] }),
    }));

    await expect(api.getIncidents("recovered")).resolves.toEqual([{ _id: "incident-1" }]);
    expect(fetch).toHaveBeenCalledWith("/api/incidents?status=recovered", expect.any(Object));
  });

  it("surfaces API errors and network failures to the UI", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ error: { message: "Invalid monitor URL" } }),
    }));
    await expect(api.getMonitors()).rejects.toThrow("Invalid monitor URL");

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    await expect(api.getMonitors()).rejects.toThrow("Could not reach WatchTime");
  });
});
