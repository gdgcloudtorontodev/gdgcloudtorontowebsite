import { processSponsorVerification } from '../../server/verifySponsorCertificate';
import { createNetlifyVerificationHandler } from '../../server/httpSecurity';

export const handler = createNetlifyVerificationHandler(
  processSponsorVerification,
  'Server error verifying sponsor certificate. Please try again later.'
);
