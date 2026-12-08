import { processTicketVerification } from '../../server/verifyTicket';
import { createNetlifyVerificationHandler } from '../../server/httpSecurity';

export const handler = createNetlifyVerificationHandler(
  processTicketVerification,
  'Server error processing ticket verification. Please try again later.'
);
