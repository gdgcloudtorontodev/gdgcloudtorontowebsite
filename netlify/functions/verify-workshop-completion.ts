import { processWorkshopCompletionVerification } from '../../server/verifyWorkshopCompletion';
import { createNetlifyVerificationHandler } from '../../server/httpSecurity';

export const handler = createNetlifyVerificationHandler(
  processWorkshopCompletionVerification,
  'Server error verifying workshop completion. Please try again later.'
);
