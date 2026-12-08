export const MAX_JSON_BODY_BYTES = 16 * 1024;
export const DEFAULT_UPSTREAM_TIMEOUT_MS = 15_000;

export const SECURITY_API_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, no-cache, must-revalidate',
  Pragma: 'no-cache',
  'X-Content-Type-Options': 'nosniff',
};

/**
 * Safely extracts and bounds a string field from untrusted JSON input.
 */
export function readStringField(
  source: Record<string, unknown> | null | undefined,
  key: string,
  maxLength = 250
): string {
  if (!source || typeof source !== 'object') return '';
  const value = source[key];
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  return trimmed.length > maxLength ? trimmed.slice(0, maxLength) : trimmed;
}

/**
 * Validates basic email format and RFC 5321 maximum length.
 */
export function isValidEmail(email: string): boolean {
  const clean = email.trim();
  if (!clean || clean.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean);
}

/**
 * Wraps fetch with an AbortController timeout so upstream outages cannot hang serverless handlers.
 */
export async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = DEFAULT_UPSTREAM_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Factory for Netlify serverless verification handlers with strict method, size, JSON, and header controls.
 */
export function createNetlifyVerificationHandler<TResult extends { success: boolean; message?: string }>(
  verifyFn: (body: any) => Promise<TResult>,
  fallbackErrorMessage: string
) {
  return async (event: any) => {
    const method = String(event?.httpMethod || '').toUpperCase();
    if (method !== 'POST') {
      return {
        statusCode: 405,
        headers: {
          ...SECURITY_API_HEADERS,
          Allow: 'POST',
        },
        body: JSON.stringify({
          success: false,
          message: 'Method Not Allowed. Only POST requests are supported.',
        }),
      };
    }

    const rawBody = typeof event?.body === 'string' ? event.body : '';
    if (Buffer.byteLength(rawBody, 'utf8') > MAX_JSON_BODY_BYTES) {
      return {
        statusCode: 413,
        headers: SECURITY_API_HEADERS,
        body: JSON.stringify({
          success: false,
          message: 'Request payload is too large.',
        }),
      };
    }

    let parsedBody: unknown = {};
    if (rawBody) {
      try {
        parsedBody = JSON.parse(rawBody);
      } catch {
        return {
          statusCode: 400,
          headers: SECURITY_API_HEADERS,
          body: JSON.stringify({
            success: false,
            message: 'Invalid JSON request payload.',
          }),
        };
      }
    }

    if (!parsedBody || typeof parsedBody !== 'object' || Array.isArray(parsedBody)) {
      return {
        statusCode: 400,
        headers: SECURITY_API_HEADERS,
        body: JSON.stringify({
          success: false,
          message: 'Request body must be a JSON object.',
        }),
      };
    }

    try {
      const result = await verifyFn(parsedBody);
      return {
        statusCode: result.success ? 200 : 400,
        headers: SECURITY_API_HEADERS,
        body: JSON.stringify(result),
      };
    } catch (err) {
      console.error('Verification handler error:', err);
      return {
        statusCode: 500,
        headers: SECURITY_API_HEADERS,
        body: JSON.stringify({
          success: false,
          message: fallbackErrorMessage,
        }),
      };
    }
  };
}
