export interface WorkshopCompletionCertificateData {
  participantName: string;
  email: string;
  orderNumber: string;
  workshopDate: string;
  formattedWorkshopDate: string;
  workshopName: string;
  completionStatus: string;
  credentialId: string;
  issueYear: string;
  issueMonth: string;
}

export interface WorkshopCompletionValidationResponse {
  success: boolean;
  message: string;
  data?: WorkshopCompletionCertificateData;
}

export async function verifyWorkshopCompletion(params: {
  fullName: string;
  email: string;
  orderNumber: string;
}): Promise<WorkshopCompletionValidationResponse> {
  const cleanName = params.fullName.trim();
  const cleanEmail = params.email.trim();
  const cleanOrder = params.orderNumber.trim();

  if (!cleanName || !cleanEmail || !cleanOrder) {
    return {
      success: false,
      message: 'Please enter your Full Name, Email Address, and Eventbrite Order Number.',
    };
  }

  try {
    const res = await fetch('/api/verify-workshop-completion', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        fullName: cleanName,
        email: cleanEmail,
        orderNumber: cleanOrder,
      }),
    });

    const data = await res.json().catch(() => null);

    if (!res.ok || !data?.success) {
      return {
        success: false,
        message:
          data?.message ||
          `Unable to verify workshop completion (HTTP ${res.status}).`,
      };
    }

    return data;
  } catch (err: any) {
    console.error('Workshop completion verification error:', err);
    return {
      success: false,
      message:
        'Unable to reach the workshop verification service. Please check your connection and try again.',
    };
  }
}
