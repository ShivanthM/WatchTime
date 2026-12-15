const dns = require("node:dns/promises");
const ipaddr = require("ipaddr.js");

const blockedLocalSuffixes = [
  ".localhost",
  ".local",
  ".internal",
  ".lan",
  ".home",
  ".test",
  ".invalid",
  ".example",
];
const blockedIpv4Ranges = [
  ipaddr.IPv4.parseCIDR("198.18.0.0/15"),
];
const blockedIpv6Ranges = [
  ipaddr.IPv6.parseCIDR("100::/64"),
  ipaddr.IPv6.parseCIDR("2001::/23"),
  ipaddr.IPv6.parseCIDR("3fff::/20"),
];
const ipv6GlobalUnicast = ipaddr.IPv6.parseCIDR("2000::/3");

function unsafeTarget(message) {
  const error = new Error(message);
  error.code = "UNSAFE_TARGET";
  return error;
}

function isPublicAddress(address) {
  if (!ipaddr.isValid(address)) {
    return false;
  }

  const parsed = ipaddr.process(address);
  if (parsed.range() !== "unicast") {
    return false;
  }

  if (parsed.kind() === "ipv4") {
    return !blockedIpv4Ranges.some(([network, prefix]) => parsed.match(network, prefix));
  }

  return (
    parsed.match(ipv6GlobalUnicast[0], ipv6GlobalUnicast[1]) &&
    !blockedIpv6Ranges.some(([network, prefix]) => parsed.match(network, prefix))
  );
}

async function validateTargetUrl(input, lookup = dns.lookup) {
  let url;
  try {
    url = new URL(input);
  } catch {
    throw unsafeTarget("Target URL is invalid");
  }

  if (!["http:", "https:"].includes(url.protocol)) {
    throw unsafeTarget("Only HTTP and HTTPS target URLs are supported");
  }

  if (url.username || url.password) {
    throw unsafeTarget("Target URLs must not contain credentials");
  }

  const hostname = url.hostname.replace(/^\[|\]$/g, "").toLowerCase().replace(/\.$/, "");
  if (
    !hostname ||
    hostname === "localhost" ||
    blockedLocalSuffixes.some((suffix) => hostname.endsWith(suffix))
  ) {
    throw unsafeTarget("Target hostname is not public");
  }

  let addresses;
  if (ipaddr.isValid(hostname)) {
    addresses = [{ address: hostname, family: ipaddr.parse(hostname).kind() === "ipv6" ? 6 : 4 }];
  } else {
    try {
      addresses = await lookup(hostname, { all: true, verbatim: true });
    } catch (error) {
      if (error.code === "ETIMEDOUT") {
        throw error;
      }

      throw unsafeTarget("Target hostname could not be resolved");
    }
  }

  if (!addresses.length || addresses.some(({ address }) => !isPublicAddress(address))) {
    throw unsafeTarget("Target hostname resolves to a non-public address");
  }

  return {
    url,
    addresses: addresses.map(({ address, family }) => ({ address, family })),
  };
}

module.exports = { isPublicAddress, validateTargetUrl };
