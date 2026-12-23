import { sendSlackNotification } from './slack.ts';

Deno.test(
  'sends a plain-text Slack notification and rejects failed delivery',
  async () => {
    const originalFetch = globalThis.fetch;
    let capturedUrl = '';
    let capturedBody = '';

    try {
      globalThis.fetch = async (input, init) => {
        capturedUrl = String(input);
        capturedBody = String(init?.body);
        return new Response('ok', { status: 200 });
      };

      await sendSlackNotification('https://hooks.slack.com/services/test', {
        name: 'Taylor <@here>',
        email: 'taylor@example.com',
        message: 'Please contact me.',
      });

      if (capturedUrl !== 'https://hooks.slack.com/services/test') {
        throw new Error('The Slack webhook URL was not used.');
      }
      const payload = JSON.parse(capturedBody);
      if (
        payload.mrkdwn !== false ||
        !payload.text.includes('Name: Taylor ‹@here›') ||
        !payload.text.includes('Email: taylor@example.com') ||
        !payload.text.includes('Please contact me.')
      ) {
        throw new Error('The Slack notification payload was incorrect.');
      }

      globalThis.fetch = async () => new Response('failed', { status: 500 });
      let deliveryFailed = false;
      try {
        await sendSlackNotification('https://hooks.slack.com/services/test', {
          name: 'Taylor',
          email: 'taylor@example.com',
          message: 'Hello.',
        });
      } catch {
        deliveryFailed = true;
      }
      if (!deliveryFailed) {
        throw new Error('A failed Slack response should reject delivery.');
      }
    } finally {
      globalThis.fetch = originalFetch;
    }
  }
);
