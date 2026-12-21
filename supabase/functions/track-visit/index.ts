import {
  corsHeaders,
  insertRow,
  isAllowedOrigin,
  jsonResponse,
} from '../_shared/http.ts';

Deno.serve(async (request: Request): Promise<Response> => {
  const origin = request.headers.get('origin') || '';
  if (request.method === 'OPTIONS') {
    return new Response('ok', {
      headers: corsHeaders(origin),
    });
  }
  if (!isAllowedOrigin(origin)) {
    return jsonResponse(origin, 403, { error: 'Origin not allowed.' });
  }
  if (request.method !== 'POST') {
    return jsonResponse(origin, 405, { error: 'Method not allowed.' });
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch (error) {
    return jsonResponse(origin, 400, { error: 'Invalid request body.' });
  }
  if (new TextEncoder().encode(rawBody).length > 1000) {
    return jsonResponse(origin, 413, { error: 'Request is too large.' });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch (error) {
    return jsonResponse(origin, 400, { error: 'Invalid request body.' });
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return jsonResponse(origin, 400, { error: 'Invalid request body.' });
  }

  const visitData = payload as Record<string, unknown>;
  const pagePath =
    typeof visitData.pagePath === 'string' ? visitData.pagePath.trim() : '';
  if (
    !pagePath.startsWith('/') ||
    pagePath.startsWith('//') ||
    pagePath.includes('?') ||
    pagePath.includes('#') ||
    pagePath.length > 500
  ) {
    return jsonResponse(origin, 400, { error: 'Invalid page path.' });
  }

  try {
    const saved = await insertRow('portfolio_page_views', {
      page_path: pagePath,
    });
    if (!saved) {
      return jsonResponse(origin, 502, {
        error: 'Unable to record this visit.',
      });
    }
    return jsonResponse(origin, 201, { ok: true });
  } catch (error) {
    console.error('Portfolio visit could not be recorded.', error);
    return jsonResponse(origin, 502, { error: 'Unable to record this visit.' });
  }
});
