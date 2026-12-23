export interface ContactSubmission {
  name: string;
  email: string;
  message: string;
}

export async function sendSlackNotification(
  webhookUrl: string,
  submission: ContactSubmission
): Promise<void> {
  const safeText = (value: string) =>
    value.replace(/[<>]/g, (character) => (character === '<' ? '‹' : '›'));
  const text = [
    'New portfolio contact form submission',
    `Name: ${safeText(submission.name)}`,
    `Email: ${safeText(submission.email)}`,
    'Message:',
    safeText(submission.message),
  ].join('\n');

  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, mrkdwn: false }),
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) {
    throw new Error(`Slack webhook returned status ${response.status}.`);
  }
}
