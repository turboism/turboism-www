/** Retired service: do not redirect to or invoke the former chat backend. */
function unavailable() { return new Response('Chat is no longer available', { status: 410, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } }); }
export { unavailable as GET, unavailable as HEAD, unavailable as POST, unavailable as PUT, unavailable as PATCH, unavailable as DELETE, unavailable as OPTIONS };
