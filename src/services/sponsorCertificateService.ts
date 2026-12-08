export interface SponsorCertificateData {
  organizationName: string;
  preferredCertificateName: string;
  email: string;
  eventName: string;
  eventDate: string;
  formattedEventDate: string;
  sponsorshipCategory: string;
  sponsorshipCategoryShort: string;
  validationStatus: string;
  credentialId: string;
  issueYear: string;
  issueMonth: string;
}

export interface SponsorVerificationResponse {
  success: boolean;
  message: string;
  data?: SponsorCertificateData;
}

export async function verifySponsorCertificate(params: {
  organizationName: string;
  email: string;
  eventDate: string;
}): Promise<SponsorVerificationResponse> {
  const cleanOrg = params.organizationName.trim();
  const cleanEmail = params.email.trim();
  const cleanDate = params.eventDate.trim();

  if (!cleanOrg || !cleanEmail || !cleanDate) {
    return {
      success: false,
      message:
        'Please enter Organization Name, Recipient Email Address, and Event Date.',
    };
  }

  try {
    const res = await fetch('/api/verify-sponsor-certificate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        organizationName: cleanOrg,
        email: cleanEmail,
        eventDate: cleanDate,
      }),
    });

    const data = await res.json().catch(() => null);

    if (!res.ok || !data?.success) {
      return {
        success: false,
        message:
          data?.message ||
          `Unable to verify sponsor certificate (HTTP ${res.status}).`,
      };
    }

    return data;
  } catch (err: any) {
    console.error('Sponsor certificate verification error:', err);
    return {
      success: false,
      message:
        'Unable to reach the sponsor verification service. Please check your connection and try again.',
    };
  }
}
