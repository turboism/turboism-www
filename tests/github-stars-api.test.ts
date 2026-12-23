import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GITHUB_REPO_API_URL,
  handleGitHubStarsRequest,
  loadRepositoryStarCount,
} from '../src/lib/github-stars-api.mjs';

test('loadRepositoryStarCount reads stargazers_count and forwards bearer token when configured', async () => {
  let requestedUrl = '';
  let requestedHeaders: Record<string, string> = {};
  const fakeFetch = (async (url: string | URL | Request, init?: RequestInit) => {
    requestedUrl = String(url);
    requestedHeaders = (init?.headers ?? {}) as Record<string, string>;
    return Response.json({ stargazers_count: 42 });
  }) as typeof fetch;

  const count = await loadRepositoryStarCount(fakeFetch, { githubToken: 'test-token' });
  assert.equal(count, 42);
  assert.equal(requestedUrl, GITHUB_REPO_API_URL);
  assert.equal(requestedHeaders.Authorization, 'Bearer test-token');
  assert.equal(requestedHeaders.Accept, 'application/vnd.github+json');
});

test('loadRepositoryStarCount returns null on upstream HTTP error or invalid payload', async () => {
  const errorFetch = (async () => new Response('rate limited', { status: 403 })) as typeof fetch;
  assert.equal(await loadRepositoryStarCount(errorFetch), null);

  const invalidFetch = (async () => Response.json({ stargazers_count: -1 })) as typeof fetch;
  assert.equal(await loadRepositoryStarCount(invalidFetch), null);
});

test('handleGitHubStarsRequest returns CORS and long public cache headers on success', async () => {
  const response = await handleGitHubStarsRequest({ getStarCount: async () => 128 });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), '*');
  assert.match(response.headers.get('Cache-Control') ?? '', /s-maxage=900/);
  assert.deepEqual(await response.json(), { stars: 128 });
});

test('handleGitHubStarsRequest degrades gracefully with short cache when loader throws', async () => {
  const response = await handleGitHubStarsRequest({
    getStarCount: async () => {
      throw new Error('upstream down');
    },
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), '*');
  assert.match(response.headers.get('Cache-Control') ?? '', /s-maxage=60/);
  assert.deepEqual(await response.json(), { stars: null });
});
