import { loadReleaseChannel } from '@/data/releases';
import { isReleaseChannel } from '@/lib/releases/version';
import { respondToUpdate, updateHeaders } from '@/lib/releases/response';
export const dynamic = 'force-dynamic';
type Context = { params: Promise<{ channel: string }> };
export async function GET(request: Request, context: Context) {
  const name = (await context.params).channel;
  const channel = name.endsWith('.json') ? name.slice(0, -5) : null;
  if (!isReleaseChannel(channel)) return new Response(request.method === 'HEAD' ? null : JSON.stringify({ schemaVersion: 1, error: { code: 'UNKNOWN_CHANNEL' } }), { status: 404, headers: { ...updateHeaders, 'Cache-Control': 'no-store' } });
  return respondToUpdate(request, await loadReleaseChannel(channel));
}
export const HEAD = GET;
export function OPTIONS() { return new Response(null, { status: 204, headers: { ...updateHeaders, Allow: 'GET, HEAD, OPTIONS', 'Access-Control-Max-Age': '600' } }); }
