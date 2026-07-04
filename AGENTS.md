<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Preview Rules

- When starting a preview server for the user, also start a public tunnel and share the tunnel URL. Do not provide only `localhost`, `127.0.0.1`, or `0.0.0.0`.
- Prefer a production-like preview server plus tunnel when practical.
- If using `next dev` through a tunnel, add the active tunnel host to `allowedDevOrigins` in `next.config.ts` so dev assets and HMR are not blocked by Next.js origin checks.
