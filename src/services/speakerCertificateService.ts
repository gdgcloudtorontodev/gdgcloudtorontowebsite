export interface SpeakerCertificateData {
  speakerName: string;
  email: string;
  eventDate: string;
  formattedEventDate: string;
  topic: string;
  validationStatus: string;
  credentialId: string;
  issueYear: string;
  issueMonth: string;
}

export interface SpeakerVerificationResponse {
  success: boolean;
  message: string;
  data?: SpeakerCertificateData;
}

export async function verifySpeakerCertificate(params: {
  fullName: string;
  email: string;
  eventDate: string;
  topic: string;
}): Promise<SpeakerVerificationResponse> {
  const cleanName = params.fullName.trim();
  const cleanEmail = params.email.trim();
  const cleanDate = params.eventDate.trim();
  const cleanTopic = params.topic.trim();

  if (!cleanName || !cleanEmail || !cleanDate || !cleanTopic) {
    return {
      success: false,
      message: 'Please enter your Full Name, Email, Event Date, and Topic.',
    };
  }

  try {
    const res = await fetch('/api/verify-speaker-certificate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        fullName: cleanName,
        email: cleanEmail,
        eventDate: cleanDate,
        topic: cleanTopic,
      }),
    });

    const data = await res.json().catch(() => null);

    if (!res.ok || !data?.success) {
      return {
        success: false,
        message:
          data?.message ||
          `Unable to verify speaker certificate (HTTP ${res.status}).`,
      };
    }

    return data;
  } catch (err: any) {
    console.error('Speaker certificate verification error:', err);
    return {
      success: false,
      message:
        'Unable to reach the speaker verification service. Please check your connection and try again.',
    };
  }
}
