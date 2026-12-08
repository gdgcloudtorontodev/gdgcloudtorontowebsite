import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { processTicketVerification } from './server/verifyTicket';
import { processWorkshopCompletionVerification } from './server/verifyWorkshopCompletion';
import { processSpeakerVerification } from './server/verifySpeakerCertificate';
import { processSponsorVerification } from './server/verifySponsorCertificate';
import { MAX_JSON_BODY_BYTES, SECURITY_API_HEADERS } from './server/httpSecurity';

function writeJsonResponse(res: any, statusCode: number, payload: unknown, extraHeaders?: Record<string, string>) {
  res.statusCode = statusCode;
  for (const [key, value] of Object.entries({ ...SECURITY_API_HEADERS, ...extraHeaders })) {
    res.setHeader(key, value);
  }
  res.end(JSON.stringify(payload));
}

function createJsonPostMiddleware(handler: (body: any) => Promise<{ success: boolean; [key: string]: any }>) {
  return (req: any, res: any) => {
    if (req.method !== 'POST') {
      writeJsonResponse(
        res,
        405,
        { success: false, message: 'Method Not Allowed. Only POST requests are supported.' },
        { Allow: 'POST' }
      );
      return;
    }

    const chunks: Buffer[] = [];
    let totalBytes = 0;
    let payloadTooLarge = false;

    req.on('data', (chunk: Buffer | string) => {
      if (payloadTooLarge) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, 'utf8');
      totalBytes += buf.length;
      if (totalBytes > MAX_JSON_BODY_BYTES) {
        payloadTooLarge = true;
        writeJsonResponse(res, 413, { success: false, message: 'Request payload is too large.' });
        return;
      }
      chunks.push(buf);
    });

    req.on('end', async () => {
      if (payloadTooLarge) return;
      try {
        const rawBody = Buffer.concat(chunks).toString('utf8');
        let parsed: any = {};
        if (rawBody) {
          try {
            parsed = JSON.parse(rawBody);
          } catch {
            writeJsonResponse(res, 400, { success: false, message: 'Invalid JSON payload received.' });
            return;
          }
        }
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          writeJsonResponse(res, 400, { success: false, message: 'Request body must be a JSON object.' });
          return;
        }
        const result = await handler(parsed);
        writeJsonResponse(res, result.success ? 200 : 400, result);
      } catch (err: any) {
        console.error('API Handler Error:', err);
        writeJsonResponse(res, 500, { success: false, message: 'Internal Server Error' });
      }
    });
  };
}

function ticketValidationPlugin(): Plugin {
  const handleTicketApi = createJsonPostMiddleware(processTicketVerification);
  const handleWorkshopCompletionApi = createJsonPostMiddleware(processWorkshopCompletionVerification);
  const handleSpeakerApi = createJsonPostMiddleware(processSpeakerVerification);
  const handleSponsorApi = createJsonPostMiddleware(processSponsorVerification);

  return {
    name: 'api-ticket-validator',
    configureServer(server) {
      server.middlewares.use('/api/verify-ticket', handleTicketApi);
      server.middlewares.use('/api/verify-workshop-completion', handleWorkshopCompletionApi);
      server.middlewares.use('/api/verify-speaker-certificate', handleSpeakerApi);
      server.middlewares.use('/api/verify-sponsor-certificate', handleSponsorApi);
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/verify-ticket', handleTicketApi);
      server.middlewares.use('/api/verify-workshop-completion', handleWorkshopCompletionApi);
      server.middlewares.use('/api/verify-speaker-certificate', handleSpeakerApi);
      server.middlewares.use('/api/verify-sponsor-certificate', handleSponsorApi);
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // Populate process.env for server middleware
  if (env.EVENTBRITE_API_TOKEN && !process.env.EVENTBRITE_API_TOKEN) {
    process.env.EVENTBRITE_API_TOKEN = env.EVENTBRITE_API_TOKEN;
  }
  if (env.DEVFEST_EVENTBRITE_EVENT_ID && !process.env.DEVFEST_EVENTBRITE_EVENT_ID) {
    process.env.DEVFEST_EVENTBRITE_EVENT_ID = env.DEVFEST_EVENTBRITE_EVENT_ID;
  }
  if (env.ALLOW_EARLY_VOLUNTEER_CLAIM && !process.env.ALLOW_EARLY_VOLUNTEER_CLAIM) {
    process.env.ALLOW_EARLY_VOLUNTEER_CLAIM = env.ALLOW_EARLY_VOLUNTEER_CLAIM;
  }
  if (env.WORKSHOP_COMPLETION_SHEET_ID && !process.env.WORKSHOP_COMPLETION_SHEET_ID) {
    process.env.WORKSHOP_COMPLETION_SHEET_ID = env.WORKSHOP_COMPLETION_SHEET_ID;
  }
  if (env.WORKSHOP_COMPLETION_SHEET_GID && !process.env.WORKSHOP_COMPLETION_SHEET_GID) {
    process.env.WORKSHOP_COMPLETION_SHEET_GID = env.WORKSHOP_COMPLETION_SHEET_GID;
  }
  if (env.WORKSHOP_COMPLETION_APPS_SCRIPT_URL && !process.env.WORKSHOP_COMPLETION_APPS_SCRIPT_URL) {
    process.env.WORKSHOP_COMPLETION_APPS_SCRIPT_URL = env.WORKSHOP_COMPLETION_APPS_SCRIPT_URL;
  }
  if (env.SPEAKER_SHEET_ID && !process.env.SPEAKER_SHEET_ID) {
    process.env.SPEAKER_SHEET_ID = env.SPEAKER_SHEET_ID;
  }
  if (env.SPEAKER_SHEET_GID && !process.env.SPEAKER_SHEET_GID) {
    process.env.SPEAKER_SHEET_GID = env.SPEAKER_SHEET_GID;
  }
  if (env.SPEAKER_APPS_SCRIPT_URL && !process.env.SPEAKER_APPS_SCRIPT_URL) {
    process.env.SPEAKER_APPS_SCRIPT_URL = env.SPEAKER_APPS_SCRIPT_URL;
  }
  if (env.SPONSOR_SHEET_ID && !process.env.SPONSOR_SHEET_ID) {
    process.env.SPONSOR_SHEET_ID = env.SPONSOR_SHEET_ID;
  }
  if (env.SPONSOR_SHEET_GID && !process.env.SPONSOR_SHEET_GID) {
    process.env.SPONSOR_SHEET_GID = env.SPONSOR_SHEET_GID;
  }
  if (env.SPONSOR_APPS_SCRIPT_URL && !process.env.SPONSOR_APPS_SCRIPT_URL) {
    process.env.SPONSOR_APPS_SCRIPT_URL = env.SPONSOR_APPS_SCRIPT_URL;
  }
  if (env.VOLUNTEER_PASSPHRASE_HASH && !process.env.VOLUNTEER_PASSPHRASE_HASH) {
    process.env.VOLUNTEER_PASSPHRASE_HASH = env.VOLUNTEER_PASSPHRASE_HASH;
  }
  if (env.ALLOW_DEMO_TICKETS && !process.env.ALLOW_DEMO_TICKETS) {
    process.env.ALLOW_DEMO_TICKETS = env.ALLOW_DEMO_TICKETS;
  }
  if (env.APPS_SCRIPT_SHARED_SECRET && !process.env.APPS_SCRIPT_SHARED_SECRET) {
    process.env.APPS_SCRIPT_SHARED_SECRET = env.APPS_SCRIPT_SHARED_SECRET;
  }

  return {
    plugins: [react(), ticketValidationPlugin()],
    server: {
      port: 5173,
      host: true,
    },
  };
});
