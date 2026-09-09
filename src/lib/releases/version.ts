/** Canonical SemVer without build metadata: published file identities must be unique. */
export type ReleaseChannel = 'stable' | 'beta';
const core = '(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)';
const pattern = new RegExp(`^${core}(?:-([0-9A-Za-z-]+(?:\\.[0-9A-Za-z-]+)*))?$`);
export function parseVersion(value: string) {
  const match = value.length <= 96 ? pattern.exec(value) : null;
  if (!match) throw new Error('Invalid canonical release version');
  const pre = match[4]?.split('.') ?? [];
  if (pre.some(part => /^\d+$/.test(part) && part.length > 1 && part[0] === '0')) {
    throw new Error('Numeric prerelease identifiers must not have leading zeroes');
  }
  return { core: match.slice(1, 4), pre };
}
function integerOrder(a: string, b: string) {
  return a.length === b.length ? (a === b ? 0 : a < b ? -1 : 1) : a.length < b.length ? -1 : 1;
}
export function compareVersions(a: string, b: string): number {
  const left = parseVersion(a), right = parseVersion(b);
  for (let i = 0; i < 3; i++) { const order = integerOrder(left.core[i], right.core[i]); if (order) return order; }
  if (!left.pre.length || !right.pre.length) return left.pre.length === right.pre.length ? 0 : left.pre.length ? -1 : 1;
  for (let i = 0; i < Math.max(left.pre.length, right.pre.length); i++) {
    const x = left.pre[i], y = right.pre[i];
    if (x === undefined || y === undefined) return x === undefined ? -1 : 1;
    if (x === y) continue;
    const xn = /^\d+$/.test(x), yn = /^\d+$/.test(y);
    if (xn && yn) return integerOrder(x, y);
    if (xn !== yn) return xn ? -1 : 1;
    return x < y ? -1 : 1;
  }
  return 0;
}
export function requireChannelVersion(version: string, channel: ReleaseChannel): string {
  const parsed = parseVersion(version);
  if ((channel === 'stable') !== (parsed.pre.length === 0)) throw new Error(`Version has an invalid format for ${channel}`);
  return version;
}
export function isReleaseChannel(value: unknown): value is ReleaseChannel { return value === 'stable' || value === 'beta'; }
