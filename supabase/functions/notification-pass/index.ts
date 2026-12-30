import { notificationWorker, requireEnv } from '../_shared/edge.ts';
import { createSmtpProvider } from '../_shared/notification-provider.ts';
import { createDeliveryPass } from '../_shared/notifications.ts';

const MAX_PASSES = 20;
const SMTP_TIMEOUT_MS = 10_000;

function mailSettings() {
  const host = requireEnv('NOTIFICATION_SMTP_HOST').trim();
  const port = Number(requireEnv('NOTIFICATION_SMTP_PORT'));
  const sender = requireEnv('NOTIFICATION_SENDER').trim();
  if (!Number.isInteger(port) || port < 1 || port > 65_535) throw new Error('NOTIFICATION_SMTP_PORT is not a port number');
  if (!/^[^\s<>@]+@[^\s<>@]+$/.test(sender)) throw new Error('NOTIFICATION_SENDER is not an email address');
  return { host, port, sender };
}

function reasonOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

Deno.serve((request) => {
  const worker = notificationWorker();
  if (request.method !== 'POST' || !worker.admits(request)) return new Response(null, { status: 401 });
  let settings: ReturnType<typeof mailSettings>;
  try {
    settings = mailSettings();
  } catch (error) {
    const reason = `notification pass cannot send: ${reasonOf(error)}`;
    console.error(reason);
    return Response.json({ ok: false, reason }, { status: 500 });
  }
  const epoch = `notification-pass:${crypto.randomUUID()}`;
  const pass = createDeliveryPass({
    outbox: worker,
    provider: createSmtpProvider({ ...settings, timeoutMs: SMTP_TIMEOUT_MS }),
    process: { epoch: () => epoch },
  });
  EdgeRuntime.waitUntil(pass.drain({ passes: MAX_PASSES }).catch((error) => {
    console.error(`${epoch} failed: ${reasonOf(error)}`);
  }));
  return new Response(null, { status: 202 });
});
