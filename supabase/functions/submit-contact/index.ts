import {
  corsHeaders,
  insertRow,
  isAllowedOrigin,
  jsonResponse,
} from '../_shared/http.ts';
import { sendSlackNotification } from '../_shared/slack.ts';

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
  if (new TextEncoder().encode(rawBody).length > 8000) {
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

  const formData = payload as Record<string, unknown>;
  const name = typeof formData.name === 'string' ? formData.name.trim() : '';
  const email = typeof formData.email === 'string' ? formData.email.trim() : '';
  const message =
    typeof formData.message === 'string' ? formData.message.trim() : '';
  const website =
    typeof formData.website === 'string' ? formData.website.trim() : '';

  if (website) {
    return jsonResponse(origin, 200, { ok: true });
  }
  if (
    name.length < 1 ||
    name.length > 100 ||
    email.length < 3 ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    message.length < 1 ||
    message.length > 5000
  ) {
    return jsonResponse(origin, 400, {
      error: 'Please check the form fields.',
    });
  }

  try {
    const saved = await insertRow('contact_submissions', {
      name,
      email,
      message,
    });
    if (!saved) {
      return jsonResponse(origin, 502, {
        error: 'Unable to save this message.',
      });
    }

    const slackWebhookUrl = Deno.env.get('SLACK_WEBHOOK_URL');
    if (!slackWebhookUrl) {
      console.error(
        'Slack notification is disabled because SLACK_WEBHOOK_URL is not configured.'
      );
    } else {
      try {
        await sendSlackNotification(slackWebhookUrl, { name, email, message });
      } catch {
        console.error(
          'Slack notification failed; the contact submission was saved.'
        );
      }
    }

    return jsonResponse(origin, 201, { ok: true });
  } catch (error) {
    console.error('Contact submission could not be saved.', error);
    return jsonResponse(origin, 502, {
      error: 'Unable to save this message.',
    });
  }
});
