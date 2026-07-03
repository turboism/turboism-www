# Turboism Placeholder

Temporary single-page placeholder for `www.turboism.dev`.

## Deploy to Vercel

### Option 1: Vercel CLI (recommended)

```bash
cd placeholder
npx vercel --prod
```

Then add `www.turboism.dev` as a custom domain in the Vercel dashboard.

### Option 2: Vercel Dashboard

1. Go to https://vercel.com/new
2. Import this GitHub repo
3. Set root directory to `placeholder`
4. Deploy
5. Add `www.turboism.dev` in Project Settings → Domains

## DNS Setup

In Cloudflare, point `www.turboism.dev` to Vercel:

```
CNAME  www  cname.vercel-dns.com
```

Then verify the domain in Vercel dashboard.
