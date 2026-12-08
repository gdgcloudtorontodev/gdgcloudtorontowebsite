import { processSpeakerVerification } from '../../server/verifySpeakerCertificate';
import { createNetlifyVerificationHandler } from '../../server/httpSecurity';

export const handler = createNetlifyVerificationHandler(
  processSpeakerVerification,
  'Server error verifying speaker certificate. Please try again later.'
);
