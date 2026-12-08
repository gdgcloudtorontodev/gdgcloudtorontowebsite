import { fetchWithTimeout } from './httpSecurity';

export interface EventbriteOrderMatchResult {
  matched: boolean;
  message: string;
  orderId?: string;
  eventId?: string;
  eventName?: string;
  eventStartLocal?: string;
  attendeeName?: string;
  attendeeEmail?: string;
}

const orgCache = new Map<string, string[]>();

function normalizeText(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function normalizeOrderNumber(value: string): string {
  return value
    .trim()
    .replace(/^(order|eb)[\s#:-]*/i, '')
    .replace(/#/g, '')
    .replace(/[^a-zA-Z0-9_-]/g, '');
}

async function getOrganizerOrgIds(token: string): Promise<string[]> {
  const cached = orgCache.get(token);
  if (cached) return cached;

  const res = await fetchWithTimeout('https://www.eventbriteapi.com/v3/users/me/organizations/', {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    throw new Error(`Eventbrite organizations lookup failed (HTTP ${res.status}).`);
  }

  const data: any = await res.json();
  const orgIds: string[] = (data?.organizations || [])
    .map((org: any) => String(org?.id || '').trim())
    .filter(Boolean);

  orgCache.set(token, orgIds);
  return orgIds;
}

function getOrderAttendeeNamesAndEmails(orderData: any): Array<{ name: string; email: string }> {
  const entries: Array<{ name: string; email: string }> = [];

  const attendees: any[] = Array.isArray(orderData?.attendees) ? orderData.attendees : [];
  for (const att of attendees) {
    const p = att?.profile;
    if (!p) continue;
    const combinedName =
      p.first_name || p.last_name
        ? `${p.first_name || ''} ${p.last_name || ''}`.trim()
        : String(p.name || '').trim();
    const email = String(p.email || '').trim();
    if (combinedName || email) {
      entries.push({ name: combinedName, email });
    }
  }

  const buyerName = String(orderData?.name || '').trim();
  const buyerEmail = String(orderData?.email || '').trim();
  if (buyerName || buyerEmail) {
    entries.push({ name: buyerName, email: buyerEmail });
  }

  return entries;
}

/**
 * One-time multi-event Eventbrite verification:
 * Uses a single EVENTBRITE_API_TOKEN to validate any order across any event
 * owned by the organizer's Eventbrite organizations.
 */
export async function verifyOrderAcrossAllOrganizerEvents(params: {
  fullName: string;
  email: string;
  orderNumber: string;
}): Promise<EventbriteOrderMatchResult> {
  const token = process.env.EVENTBRITE_API_TOKEN?.trim();
  if (!token) {
    return {
      matched: false,
      message:
        'EVENTBRITE_API_TOKEN is not configured in environment variables.',
    };
  }

  const cleanOrder = normalizeOrderNumber(params.orderNumber);
  const cleanEmail = normalizeText(params.email);
  const cleanName = normalizeText(params.fullName);

  if (!cleanOrder) {
    return {
      matched: false,
      message: 'Please provide a valid Eventbrite order number.',
    };
  }

  try {
    const [orgIds, orderRes] = await Promise.all([
      getOrganizerOrgIds(token),
      fetchWithTimeout(
        `https://www.eventbriteapi.com/v3/orders/${encodeURIComponent(cleanOrder)}/?expand=attendees,event`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
        }
      ),
    ]);

    if (orderRes.status === 401) {
      return {
        matched: false,
        message: 'Eventbrite API authentication failed. Please verify EVENTBRITE_API_TOKEN.',
      };
    }

    if (orderRes.status === 403 || orderRes.status === 404) {
      return {
        matched: false,
        message: `Eventbrite Order #${cleanOrder} was not found under your Eventbrite account.`,
      };
    }

    if (!orderRes.ok) {
      return {
        matched: false,
        message: `Eventbrite API returned HTTP ${orderRes.status} for Order #${cleanOrder}.`,
      };
    }

    const orderData: any = await orderRes.json();

    if (orderData.status === 'canceled' || orderData.status === 'refunded') {
      return {
        matched: false,
        message: `Eventbrite Order #${cleanOrder} is ${orderData.status}.`,
      };
    }

    const orderOrgId = String(orderData?.event?.organization_id || '').trim();
    if (orgIds.length > 0 && orderOrgId && !orgIds.includes(orderOrgId)) {
      return {
        matched: false,
        message: `Eventbrite Order #${cleanOrder} does not belong to your organizer account.`,
      };
    }

    const entries = getOrderAttendeeNamesAndEmails(orderData);
    const emailMatches = entries.filter(
      (entry) => entry.email && normalizeText(entry.email) === cleanEmail
    );

    if (emailMatches.length === 0) {
      return {
        matched: false,
        message: `Email "${params.email.trim()}" does not match Eventbrite Order #${cleanOrder}.`,
      };
    }

    const fullMatch = emailMatches.find(
      (entry) => entry.name && normalizeText(entry.name) === cleanName
    );

    if (!fullMatch) {
      return {
        matched: false,
        message: `Full Name "${params.fullName.trim()}" does not match the attendee name registered on Eventbrite Order #${cleanOrder}.`,
      };
    }

    return {
      matched: true,
      message: 'Verified against Eventbrite organizer records.',
      orderId: cleanOrder,
      eventId: String(orderData?.event_id || orderData?.event?.id || ''),
      eventName: String(orderData?.event?.name?.text || '').trim(),
      eventStartLocal: String(orderData?.event?.start?.local || '').trim(),
      attendeeName: fullMatch.name || params.fullName.trim(),
      attendeeEmail: fullMatch.email || params.email.trim(),
    };
  } catch (err: any) {
    console.error('Multi-event Eventbrite verification error:', err);
    return {
      matched: false,
      message: 'Unable to reach Eventbrite verification right now. Please try again shortly or contact gdgcloudtoronto@gmail.com.',
    };
  }
}
