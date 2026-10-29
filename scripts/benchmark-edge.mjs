#!/usr/bin/env node
/**
 * Compare the normal DNS path with candidate edge IPv4 addresses without
 * modifying DNS, /etc/hosts, TLS verification, or the production website.
 *
 * Run this on a real mainland-China network, with proxy/VPN disabled:
 *   node scripts/benchmark-edge.mjs --url=https://turboism.dev/ --cname=vercel-cname.xingpingcn.top --runs=5
 *   node scripts/benchmark-edge.mjs --url=https://turboism.dev/download --ip=216.198.79.1 --runs=5
 *
 * The URL hostname is ALWAYS retained as the HTTPS SNI and Host value. Do not
 * compare these numbers with runs made from a VPN, cloud server in another
 * country, or at different times of day.
 */
import https from 'node:https';
import { resolve4 } from 'node:dns/promises';
import { isIP } from 'node:net';
import { performance } from 'node:perf_hooks';

const flags = new Map(process.argv.slice(2).map((arg) => {
  const separator = arg.indexOf('=');
  if (!arg.startsWith('--') || separator < 0) {
    throw new Error('Expected --key=value arguments (see the examples in this file).');
  }
  return [arg.slice(2, separator), arg.slice(separator + 1)];
}));
const target = new URL(flags.get('url') || 'https://turboism.dev/');
if (target.protocol !== 'https:' || target.username || target.password) {
  throw new Error('Only public HTTPS URLs without embedded credentials are supported.');
}
const runs = Number(flags.get('runs') || 5);
const timeout = Number(flags.get('timeout') || 15000);
if (!Number.isInteger(runs) || runs < 1 || runs > 20) throw new Error('--runs must be 1..20.');
if (!Number.isInteger(timeout) || timeout < 1000 || timeout > 60000) {
  throw new Error('--timeout must be 1000..60000 milliseconds.');
}
if ([...flags.keys()].some((key) => !['url', 'runs', 'timeout', 'ip', 'cname'].includes(key))) {
  throw new Error('Unknown option. Supported: --url, --runs, --timeout, --ip, --cname.');
}

const candidates = [{ name: 'normal DNS', ip: null }];
if (flags.has('ip')) {
  for (const ip of flags.get('ip').split(',').map((value) => value.trim())) {
    if (isIP(ip) !== 4) throw new Error('Only IPv4 --ip candidates are supported: ' + ip);
    candidates.push({ name: 'manual ' + ip, ip });
  }
}
if (flags.has('cname')) {
  const cname = flags.get('cname').trim().replace(/\.$/, '');
  if (!/^[a-z0-9.-]+$/i.test(cname) || cname.length > 253) {
    throw new Error('Invalid --cname hostname.');
  }
  const addresses = await resolve4(cname);
  for (const ip of [...new Set(addresses)].slice(0, 8)) {
    candidates.push({ name: cname + ' (' + ip + ')', ip });
  }
}
const unique = candidates.filter((candidate, index) =>
  candidate.ip === null || candidates.findIndex((item) => item.ip === candidate.ip) === index
);
if (unique.length === 1) {
  console.error('No alternative selected; use --ip=x.x.x.x or --cname=example.com to compare.');
}
function probe(candidate) {
  return new Promise((resolve) => {
    const started = performance.now();
    const points = {};
    let settled = false;
    function finish(extra) {
      if (settled) return;
      settled = true;
      resolve({
        name: candidate.name, ip: candidate.ip,
        dnsMs: candidate.ip ? 0 : points.lookup ? +(points.lookup - started).toFixed(1) : null,
        tcpMs: points.connect ? +(points.connect - (points.lookup || started)).toFixed(1) : null,
        tlsMs: points.secure ? +(points.secure - (points.connect || started)).toFixed(1) : null,
        ttfbMs: points.firstByte ? +(points.firstByte - started).toFixed(1) : null,
        totalMs: +(performance.now() - started).toFixed(1),
        ...extra,
      });
    }
    const request = https.request(target, {
      method: 'GET',
      family: 4,
      agent: false,
      servername: target.hostname,
      timeout,
      lookup: candidate.ip
        ? (hostname, options, callback) => callback(null, candidate.ip, 4)
        : undefined,
      headers: { 'user-agent': 'turboism-edge-benchmark/1.0', accept: 'text/html,application/json,*/*' },
    }, (response) => {
      points.firstByte = performance.now();
      let bytes = 0;
      response.on('data', (chunk) => { bytes += chunk.length; });
      response.on('end', () => finish({
        status: response.statusCode,
        bytes,
        ok: response.statusCode >= 200 && response.statusCode < 400,
        location: response.headers.location || null,
      }));
      response.on('error', (error) => finish({ ok: false, error: error.message }));
    });
    request.on('socket', (socket) => {
      socket.once('lookup', () => { points.lookup = performance.now(); });
      socket.once('connect', () => { points.connect = performance.now(); });
      socket.once('secureConnect', () => { points.secure = performance.now(); });
    });
    request.on('timeout', () => request.destroy(new Error('timeout')));
    request.on('error', (error) => finish({ ok: false, error: error.message }));
    request.end();
  });
}
function median(values) {
  const data = values.slice().sort((a, b) => a - b);
  if (!data.length) return null;
  const m = Math.floor(data.length / 2);
  return +(data.length % 2 ? data[m] : (data[m - 1] + data[m]) / 2).toFixed(1);
}
const measurements = [];
// Round-robin reduces (but cannot eliminate) time-of-day / short congestion bias.
for (let round = 0; round < runs; round++) {
  for (const candidate of unique) {
    measurements.push({ round: round + 1, ...await probe(candidate) });
  }
}
const summary = unique.map(({ name, ip }) => {
  const group = measurements.filter((result) => result.name === name);
  const good = group.filter((result) => result.ok);
  return {
    name, ip, successful: good.length, attempts: group.length,
    medianTtfbMs: median(good.map((result) => result.ttfbMs)),
    medianTotalMs: median(good.map((result) => result.totalMs)),
    errors: group.filter((result) => !result.ok).map((result) => result.error || 'HTTP ' + result.status),
  };
});
console.log(JSON.stringify({ url: target.href, timestamp: new Date().toISOString(), summary, measurements }, null, 2));
if (!summary[0].successful) process.exitCode = 2;
