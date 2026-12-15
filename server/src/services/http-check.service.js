const dns = require("node:dns/promises");
const http = require("node:http");
const https = require("node:https");
const { performance } = require("node:perf_hooks");
const { validateTargetUrl } = require("./target-url");

const redirectStatuses = new Set([301, 302, 303, 307, 308]);
const maximumRedirects = 3;

function makeLookup(addresses) {
  return (hostname, options, callback) => {
    if (options?.all) {
      callback(null, addresses);
      return;
    }

    callback(null, addresses[0].address, addresses[0].family);
  };
}

function requestOnce(url, addresses, timeoutMs) {
  const transport = url.protocol === "https:" ? https : http;
  const startedAt = performance.now();

  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (callback, value) => {
      if (settled) {
        return;
      }

      settled = true;
      clearTimeout(timeout);
      callback(value);
    };
    const request = transport.request(
      url,
      {
        method: "GET",
        lookup: makeLookup(addresses),
        autoSelectFamily: false,
        agent: false,
      },
      (response) => {
        finish(resolve, {
          statusCode: response.statusCode || null,
          location: response.headers.location || null,
          responseTimeMs: Math.max(0, Math.round(performance.now() - startedAt)),
        });
        response.destroy();
      },
    );

    const timeout = setTimeout(() => {
      const error = new Error("Health check timed out");
      error.code = "ETIMEDOUT";
      request.destroy(error);
    }, timeoutMs);
    request.on("error", (error) => finish(reject, error));
    request.end();
  });
}

function failed(responseTimeMs, failureCategory, failureMessage, statusCode = null) {
  return {
    success: false,
    statusCode,
    responseTimeMs,
    failureCategory,
    failureMessage,
  };
}

async function checkUrl(input, { timeoutMs = 10000, lookup, sendRequest = requestOnce } = {}) {
  const startedAt = performance.now();
  let currentUrl;
  const remainingTime = () => timeoutMs - (performance.now() - startedAt);

  try {
    currentUrl = new URL(input);
  } catch {
    return failed(0, "unsafe-target", "Target URL is invalid");
  }

  for (let redirects = 0; ; redirects += 1) {
    let vetted;
    try {
      const lookupWithinTimeout = (hostname, options) => {
        const remainingMs = remainingTime();
        if (remainingMs <= 0) {
          const error = new Error("Health check timed out");
          error.code = "ETIMEDOUT";
          throw error;
        }

        let timer;
        const lookupPromise = (lookup || dns.lookup)(hostname, options);
        return Promise.race([
          lookupPromise,
          new Promise((resolve, reject) => {
            timer = setTimeout(() => {
              const error = new Error("Health check timed out");
              error.code = "ETIMEDOUT";
              reject(error);
            }, remainingMs);
          }),
        ]).finally(() => clearTimeout(timer));
      };
      vetted = await validateTargetUrl(currentUrl.href, lookupWithinTimeout);
    } catch (error) {
      return failed(
        Math.max(0, Math.round(performance.now() - startedAt)),
        error.code === "ETIMEDOUT"
          ? "timeout"
          : error.code === "UNSAFE_TARGET"
            ? "unsafe-target"
            : "network",
        error.code === "ETIMEDOUT"
          ? "Health check timed out"
          : error.code === "UNSAFE_TARGET"
            ? error.message
            : "Target could not be validated",
      );
    }

    const remainingMs = remainingTime();
    if (remainingMs <= 0) {
      return failed(
        Math.max(0, Math.round(performance.now() - startedAt)),
        "timeout",
        "Health check timed out",
      );
    }

    let response;
    try {
      response = await sendRequest(vetted.url, vetted.addresses, remainingMs);
    } catch (error) {
      const timedOut = error.code === "ETIMEDOUT" || error.code === "ERR_SOCKET_CONNECTION_TIMEOUT";
      return failed(
        Math.max(0, Math.round(performance.now() - startedAt)),
        timedOut ? "timeout" : "network",
        timedOut ? "Health check timed out" : "Target request failed",
      );
    }

    if (!redirectStatuses.has(response.statusCode) || !response.location) {
      const success = response.statusCode >= 200 && response.statusCode < 300;
      return {
        success,
        statusCode: response.statusCode,
        responseTimeMs: Math.max(0, Math.round(performance.now() - startedAt)),
        failureCategory: success ? null : "http",
        failureMessage: success ? null : `HTTP status ${response.statusCode}`,
      };
    }

    if (redirects >= maximumRedirects) {
      return failed(
        Math.max(0, Math.round(performance.now() - startedAt)),
        "http",
        "Too many redirects",
        response.statusCode,
      );
    }

    try {
      currentUrl = new URL(response.location, vetted.url);
    } catch {
      return failed(
        Math.max(0, Math.round(performance.now() - startedAt)),
        "unsafe-target",
        "Redirect target URL is invalid",
        response.statusCode,
      );
    }
  }
}

module.exports = { checkUrl, requestOnce };
