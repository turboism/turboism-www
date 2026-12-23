/** Compatibility entry: clients should use the independent API domain directly. */
export const dynamic = "force-dynamic";
export async function GET(request: Request, context: { params: Promise<{ channel: string }> }) {
  const { channel } = await context.params;
  if (!["stable.json", "beta.json", "nightly.json"].includes(channel))
    return Response.json({ error: { code: "UNKNOWN_CHANNEL" } }, { status: 404 });
  return new Response(null, {
    status: 308,
    headers: {
      Location: `https://api.turboism.dev/v1/releases/${channel}`,
      "Cache-Control": "public, max-age=300",
    },
  });
}
export const HEAD = GET;
