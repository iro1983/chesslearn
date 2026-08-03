/**
 * ChessLearn -> SenseNova proxy
 *
 * Paste this file into the Cloudflare Worker editor and click Deploy.
 * The browser sends the user's Bearer key to this Worker; the Worker forwards
 * only the fixed OpenAI-compatible request to SenseNova.
 */

const UPSTREAM_URL = 'https://token.sensenova.cn/v1/chat/completions';

function isAllowedOrigin(origin) {
  return origin === 'https://iro1983.github.io' ||
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
}

function corsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  const headers = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Max-Age': '86400',
    'Access-Control-Expose-Headers': 'Content-Type',
    'Cache-Control': 'no-store',
    'Vary': 'Origin'
  };
  if (isAllowedOrigin(origin)) headers['Access-Control-Allow-Origin'] = origin;
  return headers;
}

function json(data, status, request) {
  const headers = corsHeaders(request);
  headers['Content-Type'] = 'application/json; charset=utf-8';
  return new Response(JSON.stringify(data), { status, headers });
}

function withCors(response, request) {
  const headers = new Headers(response.headers);
  const cors = corsHeaders(request);
  Object.keys(cors).forEach(function (key) { headers.set(key, cors[key]); });
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';

    if (origin && !isAllowedOrigin(origin)) {
      return json({ error: 'Origin not allowed' }, 403, request);
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }

    if (url.pathname === '/health' && request.method === 'GET') {
      return json({ ok: true, service: 'chesslearn-llm-proxy' }, 200, request);
    }

    if (url.pathname !== '/v1/chat/completions' || request.method !== 'POST') {
      return json({ error: 'Use POST /v1/chat/completions' }, 404, request);
    }

    const incomingAuth = request.headers.get('Authorization') || '';
    const incomingMatches = /^Bearer\s+\S+$/i.test(incomingAuth.trim());
    const secretKey = env && env.SENSENOVA_API_KEY ? String(env.SENSENOVA_API_KEY).trim() : '';
    const authorization = incomingMatches ? incomingAuth.trim() : (secretKey ? 'Bearer ' + secretKey : '');
    if (!authorization) {
      return json({ error: 'Missing SenseNova API key' }, 401, request);
    }

    let body;
    try {
      body = await request.arrayBuffer();
    } catch (error) {
      return json({ error: 'Invalid request body' }, 400, request);
    }

    const upstreamHeaders = new Headers({
      'Authorization': authorization,
      'Content-Type': 'application/json',
      'Accept': request.headers.get('Accept') || 'text/event-stream'
    });

    try {
      const upstream = await fetch(UPSTREAM_URL, {
        method: 'POST',
        headers: upstreamHeaders,
        body
      });
      return withCors(upstream, request);
    } catch (error) {
      return json({ error: 'SenseNova upstream request failed' }, 502, request);
    }
  }
};
