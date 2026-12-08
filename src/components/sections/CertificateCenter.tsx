import React, { useState } from 'react';
import {
  FileCheck,
  ShieldCheck,
  Download,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Lock,
  Printer,
  Ticket,
  ExternalLink,
  Award,
  Heart,
  Calendar,
  KeyRound,
  Eye,
  EyeOff,
  Mic,
  User,
  Mail,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  Users,
  Building2,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { LinkedinIcon } from '../ui/BrandIcons';
import {
  verifyConferenceCertificate,
  verifyVolunteerCertificate,
  VerifiedCertificate,
  DEVFEST_2026_EVENTBRITE_ID,
} from '../../services/certificateService';
import {
  downloadCertificatePdf,
  printCertificate,
  getCertificateLinkedInUrl,
} from '../../services/pdfGenerator';
import {
  verifyWorkshopCompletion,
  WorkshopCompletionCertificateData,
} from '../../services/workshopCompletionService';
import {
  downloadWorkshopCompletionPdf,
  printWorkshopCompletionCertificate,
  getWorkshopCompletionLinkedInUrl,
} from '../../services/workshopCompletionPdfGenerator';
import {
  verifySpeakerCertificate,
  SpeakerCertificateData,
} from '../../services/speakerCertificateService';
import {
  downloadSpeakerCertificatePdf,
  printSpeakerCertificate,
  getSpeakerLinkedInUrl,
} from '../../services/speakerCertificateGenerator';
import {
  verifySponsorCertificate,
  SponsorCertificateData,
} from '../../services/sponsorCertificateService';
import {
  downloadSponsorCertificatePdf,
  printSponsorCertificate,
  getSponsorLinkedInUrl,
} from '../../services/sponsorCertificateGenerator';
import { EVENT_DATA } from '../../data/event';

type ConsolidatedTab =
  | 'CONFERENCE'
  | 'WORKSHOP_COMPLETION'
  | 'VOLUNTEER'
  | 'SPEAKER'
  | 'SPONSOR';

export const CertificateCenter: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ConsolidatedTab>('CONFERENCE');

  // 1. DevFest Conference Participant form state
  const [conferenceEmail, setConferenceEmail] = useState('');
  const [conferenceOrder, setConferenceOrder] = useState('');

  // 2. Request Workshop Completion Certificate form state
  const [wsFullName, setWsFullName] = useState('');
  const [wsEmail, setWsEmail] = useState('');
  const [wsOrderNumber, setWsOrderNumber] = useState('');

  // 3. Volunteer Certificate form state
  const [volunteerName, setVolunteerName] = useState('');
  const [volunteerEmail, setVolunteerEmail] = useState('');
  const [volunteerPassphrase, setVolunteerPassphrase] = useState('');
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [volunteerRole, setVolunteerRole] = useState(
    'Volunteer Lead — Attendee Experience & Registration'
  );

  // 4. Speaker Certificate form state
  const [speakerName, setSpeakerName] = useState('');
  const [speakerEmail, setSpeakerEmail] = useState('');
  const [speakerEventDate, setSpeakerEventDate] = useState('');
  const [speakerTopic, setSpeakerTopic] = useState('');

  // 5. Appreciation for Sponsors form state
  const [sponsorOrgName, setSponsorOrgName] = useState('');
  const [sponsorEmail, setSponsorEmail] = useState('');
  const [sponsorEventDate, setSponsorEventDate] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [verifiedRecord, setVerifiedRecord] = useState<VerifiedCertificate | null>(
    null
  );
  const [verifiedRecords, setVerifiedRecords] = useState<VerifiedCertificate[]>([]);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [verifiedWorkshop, setVerifiedWorkshop] =
    useState<WorkshopCompletionCertificateData | null>(null);
  const [verifiedSpeaker, setVerifiedSpeaker] =
    useState<SpeakerCertificateData | null>(null);
  const [verifiedSponsor, setVerifiedSponsor] =
    useState<SponsorCertificateData | null>(null);

  const resetOutputs = () => {
    setErrorMessage('');
    setVerifiedRecord(null);
    setVerifiedRecords([]);
    setActiveSlideIndex(0);
    setVerifiedWorkshop(null);
    setVerifiedSpeaker(null);
    setVerifiedSponsor(null);
  };

  const handleTabChange = (tab: ConsolidatedTab) => {
    setActiveTab(tab);
    resetOutputs();
  };

  const triggerCelebration = () => {
    try {
      confetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#4285F4', '#EA4335', '#FBBC04', '#34A853'],
      });
    } catch {
      // Non-critical
    }
  };

  const handleVerifyConference = async (e: React.FormEvent) => {
    e.preventDefault();
    resetOutputs();
    setLoading(true);

    try {
      const response = await verifyConferenceCertificate(
        conferenceEmail,
        conferenceOrder
      );
      if (response.success && (response.certificates?.length || response.data)) {
        const certs =
          response.certificates && response.certificates.length > 0
            ? response.certificates
            : response.data
              ? [response.data]
              : [];
        setVerifiedRecords(certs);
        setActiveSlideIndex(0);
        setVerifiedRecord(certs[0] || null);
        triggerCelebration();
      } else {
        setErrorMessage(
          response.message || 'Verification failed. Please check your credentials.'
        );
      }
    } catch {
      setErrorMessage(
        'An unexpected error occurred during verification. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyWorkshopCompletion = async (e: React.FormEvent) => {
    e.preventDefault();
    resetOutputs();
    setLoading(true);

    try {
      const response = await verifyWorkshopCompletion({
        fullName: wsFullName,
        email: wsEmail,
        orderNumber: wsOrderNumber,
      });
      if (response.success && response.data) {
        setVerifiedWorkshop(response.data);
        triggerCelebration();
      } else {
        setErrorMessage(
          response.message ||
            'Unable to verify your workshop completion. Please check your details.'
        );
      }
    } catch {
      setErrorMessage(
        'An error occurred verifying your workshop completion. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyVolunteer = async (e: React.FormEvent) => {
    e.preventDefault();
    resetOutputs();
    setLoading(true);

    try {
      const response = await verifyVolunteerCertificate(
        volunteerName,
        volunteerPassphrase,
        volunteerRole,
        volunteerEmail
      );
      if (response.success && (response.certificates?.length || response.data)) {
        const certs =
          response.certificates && response.certificates.length > 0
            ? response.certificates
            : response.data
              ? [response.data]
              : [];
        setVerifiedRecords(certs);
        setActiveSlideIndex(0);
        setVerifiedRecord(certs[0] || null);
        triggerCelebration();
      } else {
        setErrorMessage(
          response.message ||
            'Volunteer verification failed. Please check your credentials.'
        );
      }
    } catch {
      setErrorMessage(
        'An error occurred verifying volunteer credentials. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifySpeaker = async (e: React.FormEvent) => {
    e.preventDefault();
    resetOutputs();
    setLoading(true);

    try {
      const response = await verifySpeakerCertificate({
        fullName: speakerName,
        email: speakerEmail,
        eventDate: speakerEventDate,
        topic: speakerTopic,
      });
      if (response.success && response.data) {
        setVerifiedSpeaker(response.data);
        triggerCelebration();
      } else {
        setErrorMessage(
          response.message ||
            'Unable to verify speaker details. Please check your entries and approval status.'
        );
      }
    } catch {
      setErrorMessage(
        'An error occurred verifying speaker credentials. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifySponsor = async (e: React.FormEvent) => {
    e.preventDefault();
    resetOutputs();
    setLoading(true);

    try {
      const response = await verifySponsorCertificate({
        organizationName: sponsorOrgName,
        email: sponsorEmail,
        eventDate: sponsorEventDate,
      });
      if (response.success && response.data) {
        setVerifiedSponsor(response.data);
        triggerCelebration();
      } else {
        setErrorMessage(
          response.message ||
            'Unable to verify sponsor details. Please check your entries and approval status.'
        );
      }
    } catch {
      setErrorMessage(
        'An error occurred verifying sponsor credentials. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const renderConferenceOrVolunteerPreview = (record: VerifiedCertificate) => {
    const isCarousel =
      activeTab === 'CONFERENCE' && verifiedRecords.length > 1;
    const activeRecord = isCarousel
      ? verifiedRecords[activeSlideIndex] || record
      : record;
    const isVolunteer = activeRecord.recipientType === 'VOLUNTEER';
    const borderClass = isVolunteer
      ? 'border-google-red/40'
      : 'border-google-blue/40';
    const gradientClass = isVolunteer
      ? 'bg-gradient-to-br from-white via-red-50/20 to-amber-50/20'
      : 'bg-gradient-to-br from-white via-blue-50/20 to-white';
    const textColorClass = isVolunteer
      ? 'text-google-red'
      : 'text-google-blue-dark';
    const titleText = isVolunteer
      ? 'CERTIFICATE OF VOLUNTEER EXCELLENCE & LEADERSHIP'
      : 'CERTIFICATE OF CONFERENCE PARTICIPATION';
    const badgeText = isVolunteer
      ? 'OFFICIAL VOLUNTEER LEADERSHIP CREDENTIAL'
      : 'EVENTBRITE VERIFIED CONFERENCE DELEGATE';

    return (
      <div className="space-y-5 animate-in fade-in zoom-in-95">
        {isCarousel && (
          <div className="bg-blue-50/80 border border-blue-200 rounded-2xl p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-google-blue-dark">
                <Users className="w-4 h-4 text-google-blue" />
                <span>
                  {verifiedRecords.length} Tickets Found in Order #{activeRecord.eventbriteOrderNumber}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setActiveSlideIndex((prev) =>
                      prev === 0 ? verifiedRecords.length - 1 : prev - 1
                    )
                  }
                  className="p-1.5 rounded-lg bg-white border border-blue-200 text-gray-700 hover:bg-blue-100 transition-colors cursor-pointer"
                  aria-label="Previous ticket certificate"
                  title="Previous certificate"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-[11px] font-mono font-bold text-gray-700 px-2">
                  Ticket {activeSlideIndex + 1} of {verifiedRecords.length}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setActiveSlideIndex((prev) =>
                      prev === verifiedRecords.length - 1 ? 0 : prev + 1
                    )
                  }
                  className="p-1.5 rounded-lg bg-white border border-blue-200 text-gray-700 hover:bg-blue-100 transition-colors cursor-pointer"
                  aria-label="Next ticket certificate"
                  title="Next certificate"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {verifiedRecords.map((item, idx) => (
                <button
                  key={item.credentialId || idx}
                  type="button"
                  onClick={() => setActiveSlideIndex(idx)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                    idx === activeSlideIndex
                      ? 'bg-google-blue text-white shadow-xs'
                      : 'bg-white text-gray-700 border border-blue-200 hover:bg-blue-100/70'
                  }`}
                >
                  {idx + 1}. {item.participantName}
                </button>
              ))}
            </div>
          </div>
        )}

        <div
          className={`border-4 border-double p-6 rounded-2xl relative text-center space-y-4 shadow-sm ${borderClass} ${gradientClass}`}
        >
          <div className="flex items-center justify-center">
            <img
              src="/images/gdg-cloud-toronto-logo.png"
              alt="GDG Cloud Toronto"
              className="h-14 object-contain"
            />
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-widest font-bold text-gray-500 block">
              HOSTED BY GDG CLOUD TORONTO
            </span>
            <span
              className={`text-xs font-mono uppercase tracking-widest font-extrabold block ${textColorClass}`}
            >
              {titleText}
            </span>
          </div>

          <p className="text-xs text-gray-500 italic">This is proudly presented to</p>

          <h3 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            {activeRecord.participantName}
          </h3>

          <p className="text-xs text-gray-600 max-w-md mx-auto leading-relaxed">
            {isVolunteer ? (
              <>
                in recognition of outstanding volunteer leadership, community
                dedication, and selfless service at <strong>{activeRecord.event}</strong> on{' '}
                {activeRecord.issueDate} at {activeRecord.venue}.
              </>
            ) : (
              <>
                has actively attended and participated in premier keynote sessions,
                technical talks, and developer tracks at{' '}
                <strong>{activeRecord.event}</strong> on {activeRecord.issueDate} at{' '}
                {activeRecord.venue}.
              </>
            )}
          </p>

          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-left text-xs space-y-1 font-mono">
            <div className="flex items-center justify-between text-[10px] text-google-green font-bold uppercase">
              <span className="flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {badgeText}
              </span>
              <span className="text-gray-500">
                {isVolunteer
                  ? `${activeRecord.hoursContributed || 35}+ Hours`
                  : `Event #${activeRecord.eventbriteEventId}`}
              </span>
            </div>

            <div className="text-[11px] text-gray-700">
              {isVolunteer ? (
                <>
                  Role: <strong className="text-gray-900">{activeRecord.volunteerRole}</strong>{' '}
                  &nbsp;|&nbsp; Badge: <strong>{activeRecord.volunteerBadge}</strong>
                </>
              ) : (
                <>
                  Attendee: <strong>{activeRecord.email}</strong> &nbsp;|&nbsp; Order #:{' '}
                  <strong>{activeRecord.eventbriteOrderNumber}</strong>
                </>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-gray-200 flex items-center justify-between text-[9px] font-mono text-gray-400">
            <div>
              <span className="block text-gray-900 font-bold">Ramkumar Arun & Vimal</span>
              <span>Organizers, GDG Cloud Toronto</span>
            </div>
            <div className="text-right">
              <span className="block text-gray-900 font-bold">
                {activeRecord.credentialId}
              </span>
              <span className="line-clamp-1">
                {activeRecord.verificationHash.slice(0, 16)}...
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <span className="text-xs font-mono text-google-green flex items-center gap-1 font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            Verified Authenticity
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => downloadCertificatePdf(activeRecord)}
              className="bg-google-blue hover:bg-google-blue-dark text-white px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow transition-all transform hover:scale-105 cursor-pointer"
              title="Download Vector PDF Certificate"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF Certificate</span>
            </button>

            <button
              type="button"
              onClick={() => printCertificate(activeRecord)}
              className="bg-gray-100 hover:bg-gray-200 text-gray-800 px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border border-gray-300 transition-all cursor-pointer"
              title="Print Official Certificate"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>

            <a
              href={getCertificateLinkedInUrl(activeRecord)}
              target="_blank"
              rel="noreferrer"
              className="bg-[#0A66C2] hover:bg-[#004182] text-white px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
              title="Add Credential to your LinkedIn Profile"
            >
              <LinkedinIcon size={14} className="text-white" />
              <span>Add to LinkedIn</span>
              <ExternalLink className="w-3 h-3 opacity-80" />
            </a>
          </div>
        </div>
      </div>
    );
  };

  const renderWorkshopCompletionPreview = (cert: WorkshopCompletionCertificateData) => (
    <div className="space-y-6 animate-in fade-in zoom-in-95">
      <div className="border-4 border-double border-google-green/40 bg-gradient-to-br from-white via-emerald-50/20 to-blue-50/20 p-6 rounded-2xl relative text-center space-y-4 shadow-sm">
        <div className="flex items-center justify-center">
          <img
            src="/images/gdg-cloud-toronto-logo.png"
            alt="GDG Cloud Toronto"
            className="h-14 object-contain"
          />
        </div>

        <div className="space-y-1">
          <span className="text-[10px] font-mono uppercase tracking-widest font-bold text-gray-500 block">
            HOSTED BY GDG CLOUD TORONTO
          </span>
          <span className="text-xs font-mono uppercase tracking-widest font-extrabold text-google-green-dark block">
            CERTIFICATE OF COMPLETION
          </span>
        </div>

        <p className="text-xs text-gray-500 italic">
          This certificate is proudly presented to
        </p>

        <h3 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
          {cert.participantName}
        </h3>

        <p className="text-xs text-gray-600 max-w-md mx-auto leading-relaxed">
          for successfully completing the hands-on technical workshop hosted by{' '}
          <strong>Google Developer Groups (GDG) Cloud Toronto</strong>:
        </p>

        <div className="inline-block bg-white px-4 py-2 rounded-xl border border-gray-300 text-xs font-bold text-gray-900 font-mono shadow-xs">
          {cert.workshopName}
        </div>

        <div className="text-[11px] text-gray-500 font-mono">
          Workshop Date: {cert.formattedWorkshopDate} • Status:{' '}
          <span className="text-google-green font-bold">Completed</span>
        </div>

        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-left text-xs space-y-1 font-mono">
          <div className="flex items-center justify-between text-[10px] text-google-green font-bold uppercase">
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              VERIFIED WORKSHOP COMPLETION CREDENTIAL
            </span>
            <span className="text-gray-500">{cert.completionStatus}</span>
          </div>
          <div className="text-[11px] text-gray-700 flex flex-wrap justify-between gap-2">
            <span>
              Order #: <strong className="text-gray-900">{cert.orderNumber}</strong>
            </span>
            <span>
              Email: <strong className="text-gray-900">{cert.email}</strong>
            </span>
          </div>
        </div>

        <div className="pt-4 border-t border-gray-200 flex items-center justify-between text-[9px] font-mono text-gray-400">
          <div>
            <span className="block text-gray-900 font-bold">Ramkumar Arun & Vimal</span>
            <span>Organizers, GDG Cloud Toronto</span>
          </div>
          <div className="text-right">
            <span className="block text-gray-900 font-bold">{cert.credentialId}</span>
            <span>gdgcloudtoronto.com</span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <span className="text-xs font-mono text-google-green flex items-center gap-1 font-semibold">
          <CheckCircle2 className="w-4 h-4" />
          Verified Completion Record
        </span>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadWorkshopCompletionPdf(cert)}
            className="bg-google-blue hover:bg-google-blue-dark text-white px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow transition-all transform hover:scale-105 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Certificate (PDF)</span>
          </button>

          <button
            type="button"
            onClick={() => printWorkshopCompletionCertificate(cert)}
            className="bg-gray-100 hover:bg-gray-200 text-gray-800 px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border border-gray-300 transition-all cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print as PDF</span>
          </button>

          <a
            href={getWorkshopCompletionLinkedInUrl(cert)}
            target="_blank"
            rel="noreferrer"
            className="bg-[#0A66C2] hover:bg-[#004182] text-white px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
          >
            <LinkedinIcon size={14} className="text-white" />
            <span>Add to LinkedIn</span>
            <ExternalLink className="w-3 h-3 opacity-80" />
          </a>
        </div>
      </div>
    </div>
  );

  const renderSpeakerPreview = (cert: SpeakerCertificateData) => (
    <div className="space-y-6 animate-in fade-in zoom-in-95">
      <div className="border-4 border-double border-amber-400/60 bg-gradient-to-br from-white via-amber-50/30 to-blue-50/20 p-6 rounded-2xl relative text-center space-y-4 shadow-sm">
        <div className="flex items-center justify-center">
          <img
            src="/images/gdg-cloud-toronto-logo.png"
            alt="GDG Cloud Toronto"
            className="h-14 object-contain"
          />
        </div>

        <div className="space-y-1">
          <span className="text-[10px] font-mono uppercase tracking-widest font-bold text-gray-500 block">
            HOSTED BY GDG CLOUD TORONTO
          </span>
          <span className="text-xs font-mono uppercase tracking-widest font-extrabold text-amber-700 block">
            CERTIFICATE OF SPEAKER APPRECIATION
          </span>
        </div>

        <p className="text-xs text-gray-500 italic">
          This certificate is proudly presented to
        </p>

        <h3 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
          {cert.speakerName}
        </h3>

        <p className="text-xs text-gray-600 max-w-md mx-auto leading-relaxed">
          in sincere appreciation for sharing expertise as an Official Speaker with{' '}
          <strong>Google Developer Groups (GDG) Cloud Toronto</strong> on the topic:
        </p>

        <div className="inline-block bg-white px-4 py-2 rounded-xl border border-gray-300 text-xs font-bold text-gray-900 font-mono shadow-xs">
          {cert.topic}
        </div>

        <div className="text-[11px] text-gray-500 font-mono">
          Event Date: {cert.formattedEventDate} • Official Speaker Credential
        </div>

        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-left text-xs space-y-1 font-mono">
          <div className="flex items-center justify-between text-[10px] text-google-green font-bold uppercase">
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              VERIFIED GDG CLOUD TORONTO SPEAKER
            </span>
            <span className="text-gray-500">{cert.validationStatus}</span>
          </div>
          <div className="text-[11px] text-gray-700 flex flex-wrap justify-between gap-2">
            <span>
              Speaker: <strong className="text-gray-900">{cert.speakerName}</strong>
            </span>
            <span>
              Email: <strong className="text-gray-900">{cert.email}</strong>
            </span>
          </div>
        </div>

        <div className="pt-4 border-t border-gray-200 flex items-center justify-between text-[9px] font-mono text-gray-400">
          <div>
            <span className="block text-gray-900 font-bold">Ramkumar Arun & Vimal</span>
            <span>Organizers, GDG Cloud Toronto</span>
          </div>
          <div className="text-right">
            <span className="block text-gray-900 font-bold">{cert.credentialId}</span>
            <span>gdgcloudtoronto.com</span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <span className="text-xs font-mono text-google-green flex items-center gap-1 font-semibold">
          <CheckCircle2 className="w-4 h-4" />
          Verified Speaker Record
        </span>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadSpeakerCertificatePdf(cert)}
            className="bg-google-blue hover:bg-google-blue-dark text-white px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow transition-all transform hover:scale-105 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Certificate (PDF)</span>
          </button>

          <button
            type="button"
            onClick={() => printSpeakerCertificate(cert)}
            className="bg-gray-100 hover:bg-gray-200 text-gray-800 px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border border-gray-300 transition-all cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print as PDF</span>
          </button>

          <a
            href={getSpeakerLinkedInUrl(cert)}
            target="_blank"
            rel="noreferrer"
            className="bg-[#0A66C2] hover:bg-[#004182] text-white px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
          >
            <LinkedinIcon size={14} className="text-white" />
            <span>Add to LinkedIn</span>
            <ExternalLink className="w-3 h-3 opacity-80" />
          </a>
        </div>
      </div>
    </div>
  );

  const renderSponsorPreview = (cert: SponsorCertificateData) => {
    const displayName = cert.preferredCertificateName || cert.organizationName;
    const eventName = cert.eventName || 'GDG Cloud Toronto Event';
    const categoryLabel = cert.sponsorshipCategoryShort || 'Event Sponsor & Partner';
    return (
      <div className="space-y-6 animate-in fade-in zoom-in-95">
        <div className="border-4 border-double border-indigo-400/60 bg-gradient-to-br from-white via-indigo-50/25 to-blue-50/20 p-6 rounded-2xl relative text-center space-y-4 shadow-sm">
          <div className="flex items-center justify-center">
            <img
              src="/images/gdg-cloud-toronto-logo.png"
              alt="GDG Cloud Toronto"
              className="h-14 object-contain"
            />
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-widest font-bold text-gray-500 block">
              HOSTED BY GDG CLOUD TORONTO
            </span>
            <span className="text-xs font-mono uppercase tracking-widest font-extrabold text-indigo-800 block">
              CERTIFICATE OF APPRECIATION FOR SPONSORS
            </span>
          </div>

          <p className="text-xs text-gray-500 italic">
            This certificate is proudly presented to
          </p>

          <h3 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            {displayName}
          </h3>

          <p className="text-xs text-gray-600 max-w-md mx-auto leading-relaxed">
            in sincere appreciation and gratitude for supporting{' '}
            <strong>{eventName}</strong>
            {/gdg\s*cloud\s*toronto/i.test(eventName) ? (
              ' in the capacity of:'
            ) : (
              <>
                {' '}
                hosted by <strong>Google Developer Groups (GDG) Cloud Toronto</strong> as a:
              </>
            )}
          </p>

          <div className="inline-block bg-white px-4 py-2 rounded-xl border border-indigo-200 text-xs font-bold text-indigo-900 font-mono shadow-xs">
            {categoryLabel}
          </div>

          <div className="text-[11px] text-gray-500 font-mono">
            {eventName} • Event Date: {cert.formattedEventDate}
          </div>

          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-left text-xs space-y-1 font-mono">
            <div className="flex items-center justify-between text-[10px] text-google-green font-bold uppercase">
              <span className="flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                VERIFIED GDG CLOUD TORONTO SPONSOR
              </span>
              <span className="text-gray-500">{cert.validationStatus}</span>
            </div>
            <div className="text-[11px] text-gray-700 flex flex-wrap justify-between gap-2">
              <span>
                Organization: <strong className="text-gray-900">{displayName}</strong>
              </span>
              <span>
                Event: <strong className="text-gray-900">{eventName}</strong>
              </span>
            </div>
            <div className="text-[10px] text-gray-500 flex flex-wrap justify-between gap-2">
              <span>
                Email: <strong className="text-gray-700">{cert.email}</strong>
              </span>
              <span>
                Credential ID: <strong className="text-indigo-700">{cert.credentialId}</strong>
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-gray-200 flex items-center justify-between text-[9px] font-mono text-gray-400">
            <div>
              <span className="block text-gray-900 font-bold">Ramkumar Arun & Vimal</span>
              <span>Organizers, GDG Cloud Toronto</span>
            </div>
            <div className="text-right">
              <span className="block text-gray-900 font-bold">{cert.credentialId}</span>
              <span>gdgcloudtoronto.com</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <span className="text-xs font-mono text-google-green flex items-center gap-1 font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            Verified Sponsor Record
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => downloadSponsorCertificatePdf(cert)}
              className="bg-google-blue hover:bg-google-blue-dark text-white px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow transition-all transform hover:scale-105 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Certificate (PDF)</span>
            </button>

            <button
              type="button"
              onClick={() => printSponsorCertificate(cert)}
              className="bg-gray-100 hover:bg-gray-200 text-gray-800 px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border border-gray-300 transition-all cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print as PDF</span>
            </button>

            <a
              href={getSponsorLinkedInUrl(cert)}
              target="_blank"
              rel="noreferrer"
              className="bg-[#0A66C2] hover:bg-[#004182] text-white px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <LinkedinIcon size={14} className="text-white" />
              <span>Add to LinkedIn</span>
              <ExternalLink className="w-3 h-3 opacity-80" />
            </a>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section id="my-certificate" className="py-24 bg-white relative border-t border-gray-200">
      <div id="certificate-center" className="absolute -top-24"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Consolidated Header */}
        <div className="text-center max-w-4xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-google-blue/10 border border-google-blue/20 mb-3">
            <FileCheck className="w-3.5 h-3.5 text-google-blue" />
            <span className="text-xs font-mono font-bold tracking-widest text-google-blue-dark uppercase">
              OFFICIAL GDG CLOUD TORONTO CREDENTIALS
            </span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-gray-900 tracking-tight">
            GET MY CERTIFICATE
          </h2>
          <p className="text-sm sm:text-base text-gray-600 max-w-3xl mt-2 leading-relaxed mx-auto">
            Select your certificate category below to verify your record and download
            your official certificate: <strong>DevFest Conference Participant</strong>,{' '}
            <strong>Workshop Completion</strong>, <strong>Volunteer</strong>,{' '}
            <strong>Speaker</strong>, or <strong>Appreciation for Sponsors</strong>.
          </p>

          {/* 5 Consolidated Certificate Tabs */}
          <div className="inline-flex flex-wrap items-center justify-center p-1.5 bg-gray-100 rounded-2xl mt-6 border border-gray-200 shadow-xs gap-1">
            {/* 1. DevFest Conference Participant Certificate */}
            <button
              type="button"
              onClick={() => handleTabChange('CONFERENCE')}
              className={`flex items-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                activeTab === 'CONFERENCE'
                  ? 'bg-white text-google-blue-dark shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Ticket className="w-4 h-4 text-google-blue" />
              <span>Conference Participant</span>
            </button>

            {/* 2. Request Workshop Completion Certificate */}
            <button
              type="button"
              onClick={() => handleTabChange('WORKSHOP_COMPLETION')}
              className={`flex items-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                activeTab === 'WORKSHOP_COMPLETION'
                  ? 'bg-white text-emerald-800 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Award className="w-4 h-4 text-google-green" />
              <span>Workshop Completion</span>
            </button>

            {/* 3. Volunteer Certificate Download */}
            <button
              type="button"
              onClick={() => handleTabChange('VOLUNTEER')}
              className={`flex items-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                activeTab === 'VOLUNTEER'
                  ? 'bg-white text-google-red-dark shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Heart className="w-4 h-4 text-google-red fill-google-red" />
              <span>Volunteer</span>
            </button>

            {/* 4. Speaker Certificate */}
            <button
              type="button"
              onClick={() => handleTabChange('SPEAKER')}
              className={`flex items-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                activeTab === 'SPEAKER'
                  ? 'bg-white text-amber-800 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Mic className="w-4 h-4 text-google-yellow" />
              <span>Speaker</span>
            </button>

            {/* 5. Appreciation for Sponsors */}
            <button
              type="button"
              onClick={() => handleTabChange('SPONSOR')}
              className={`flex items-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                activeTab === 'SPONSOR'
                  ? 'bg-white text-indigo-800 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Building2 className="w-4 h-4 text-indigo-600" />
              <span>Appreciation for Sponsors</span>
            </button>
          </div>
        </div>

        {/* 2-Column Verification Workflow */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start max-w-6xl mx-auto">
          {/* Left Form */}
          <div className="lg:col-span-5 bg-[#F8F9FA] p-6 sm:p-8 rounded-3xl border border-gray-200 shadow-sm space-y-5">
            {/* 1. CONFERENCE PARTICIPANT FORM */}
            {activeTab === 'CONFERENCE' && (
              <>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-mono font-bold uppercase text-google-blue-dark flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5" /> EVENTBRITE ATTENDEE LOOKUP
                    </span>
                    <span className="text-[10px] font-mono bg-orange-100 text-orange-800 font-bold px-2 py-0.5 rounded-full">
                      EVENT #{DEVFEST_2026_EVENTBRITE_ID}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">
                    DevFest Conference Participant Certificate
                  </h3>
                  <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                    Enter the email address and Order Number from your Eventbrite DevFest ticket confirmation.
                  </p>
                </div>

                <form onSubmit={handleVerifyConference} className="space-y-4">
                  <div>
                    <label className="text-xs font-mono text-gray-700 font-semibold block mb-1">
                      Registered Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={conferenceEmail}
                      onChange={(e) => setConferenceEmail(e.target.value)}
                      placeholder="e.g. alex.mercer@gmail.com"
                      className="w-full bg-white text-gray-900 text-xs px-3.5 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-google-blue"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-mono text-gray-700 font-semibold block mb-1">
                      Eventbrite Order # or Ticket ID *
                    </label>
                    <input
                      type="text"
                      required
                      value={conferenceOrder}
                      onChange={(e) => setConferenceOrder(e.target.value)}
                      placeholder="e.g. 2004248355785"
                      className="w-full bg-white text-gray-900 text-xs font-mono px-3.5 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-google-blue"
                    />
                  </div>

                  {errorMessage && (
                    <div className="bg-red-50 text-google-red p-3 rounded-xl border border-red-200 text-xs flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-google-blue hover:bg-google-blue-dark text-white font-semibold py-3 px-4 rounded-xl text-xs sm:text-sm shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Verifying with Eventbrite...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4" />
                        <span>Verify & Load Conference Certificate</span>
                      </>
                    )}
                  </button>
                </form>

                <div className="pt-2 text-center border-t border-gray-200/80">
                  <a
                    href={
                      EVENT_DATA.registration.eventbriteUrl ||
                      'https://www.eventbrite.ca/e/google-developer-group-devfest-toronto-2026-tickets-2004248355785'
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-gray-500 hover:text-google-blue flex items-center justify-center gap-1 font-mono transition-colors"
                  >
                    <span>Need tickets? Get Tickets on Eventbrite</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </>
            )}

            {/* 2. REQUEST WORKSHOP COMPLETION CERTIFICATE FORM */}
            {activeTab === 'WORKSHOP_COMPLETION' && (
              <>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-mono font-bold uppercase text-emerald-800 flex items-center gap-1">
                      <Award className="w-3.5 h-3.5 text-google-green" /> WORKSHOP CREDENTIAL LOOKUP
                    </span>
                    <span className="text-[10px] font-mono bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                      ORGANIZER VERIFIED
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">
                    Request Workshop Completion Certificate
                  </h3>
                  <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                    Enter your Full Name, Email Address, and Eventbrite Order Number to verify your approved workshop completion and generate your certificate.
                  </p>
                  <div className="mt-3 bg-emerald-50/80 border border-emerald-200/80 rounded-xl p-3 text-[11px] text-emerald-950 space-y-1 leading-relaxed">
                    <p className="font-semibold">Instructions for Workshop Participants:</p>
                    <ul className="list-disc pl-4 space-y-0.5 text-emerald-900">
                      <li>
                        <strong>Submission Window:</strong> Submit the{' '}
                        <a
                          href="https://docs.google.com/forms/d/e/1FAIpQLSdjCc8t-KuSKMUIcJsgGPqPbykIBjgFcMAnLQIuMElhbM4mbg/viewform"
                          target="_blank"
                          rel="noreferrer"
                          className="font-bold underline text-emerald-950 hover:text-emerald-700 inline-flex items-center gap-0.5"
                        >
                          <span>Workshop Completion Form</span>
                          <ExternalLink className="w-2.5 h-2.5 inline" />
                        </a>{' '}
                        within <strong>3 days</strong> from the date of the event.
                      </li>
                      <li>Use the exact full name, email address, and Eventbrite order number from your ticket and completion form submission.</li>
                      <li><strong>Verification Timeline:</strong> Please allow up to <strong>2 days</strong> from your form submission date for organizer review and approval.</li>
                    </ul>
                  </div>
                </div>

                <form onSubmit={handleVerifyWorkshopCompletion} className="space-y-4">
                  <div>
                    <label className="text-xs font-mono text-gray-700 font-semibold block mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={wsFullName}
                      onChange={(e) => setWsFullName(e.target.value)}
                      placeholder="Enter your full name as printed on certificate"
                      className="w-full bg-white text-gray-900 text-xs px-3.5 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-google-green"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-mono text-gray-700 font-semibold block mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={wsEmail}
                      onChange={(e) => setWsEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full bg-white text-gray-900 text-xs px-3.5 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-google-green"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-mono text-gray-700 font-semibold block mb-1">
                      Eventbrite Order Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={wsOrderNumber}
                      onChange={(e) => setWsOrderNumber(e.target.value)}
                      placeholder="e.g. 16169335293"
                      className="w-full bg-white text-gray-900 text-xs font-mono px-3.5 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-google-green"
                    />
                  </div>

                  {errorMessage && (
                    <div className="bg-red-50 text-google-red p-3 rounded-xl border border-red-200 text-xs flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <p className="font-semibold">{errorMessage}</p>
                        <p className="text-[11px] text-red-700">
                          Please double-check your Eventbrite order number and completion form entries. If the issue persists or your submission is awaiting approval, contact{' '}
                          <a
                            href="mailto:gdgcloudtoronto@gmail.com?subject=Workshop%20Completion%20Certificate%20Verification"
                            className="font-bold underline hover:text-red-900"
                          >
                            gdgcloudtoronto@gmail.com
                          </a>
                          .
                        </p>
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-google-green hover:bg-emerald-700 text-white font-semibold py-3 px-4 rounded-xl text-xs sm:text-sm shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Validating Sheet & Eventbrite...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4" />
                        <span>Validate & Generate Certificate</span>
                      </>
                    )}
                  </button>
                </form>

                <div className="pt-2 text-center border-t border-gray-200/80">
                  <a
                    href="mailto:gdgcloudtoronto@gmail.com?subject=Workshop%20Completion%20Certificate%20Inquiry"
                    className="text-xs text-gray-500 hover:text-emerald-700 flex items-center justify-center gap-1 font-mono transition-colors"
                  >
                    <span>Need help with workshop verification? Contact gdgcloudtoronto@gmail.com</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </>
            )}

            {/* 3. VOLUNTEER CERTIFICATE FORM (DATE VALIDATION REMOVED) */}
            {activeTab === 'VOLUNTEER' && (
              <>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-mono font-bold uppercase text-google-red-dark flex items-center gap-1">
                      <Heart className="w-3.5 h-3.5 fill-google-red" /> VOLUNTEER CREW VERIFICATION
                    </span>
                    <span className="text-[10px] font-mono bg-red-100 text-google-red-dark font-bold px-2 py-0.5 rounded-full">
                      CREW PORTAL
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">
                    Volunteer Certificate Download
                  </h3>
                  <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                    Enter your full name and the Volunteer Crew Passphrase provided by your Volunteer Lead to download your official Certificate of Volunteer Excellence & Leadership.
                  </p>
                </div>

                <form onSubmit={handleVerifyVolunteer} className="space-y-4">
                  <div>
                    <label className="text-xs font-mono text-gray-700 font-semibold block mb-1">
                      Volunteer Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={volunteerName}
                      onChange={(e) => setVolunteerName(e.target.value)}
                      placeholder="e.g. Anastasia Annin"
                      className="w-full bg-white text-gray-900 text-xs px-3.5 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-google-red"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-mono text-gray-700 font-semibold block mb-1">
                      Volunteer Email Address (Optional)
                    </label>
                    <input
                      type="email"
                      value={volunteerEmail}
                      onChange={(e) => setVolunteerEmail(e.target.value)}
                      placeholder="e.g. anastasia.annin@gdgcloudtoronto.com"
                      className="w-full bg-white text-gray-900 text-xs px-3.5 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-google-red"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-mono text-gray-700 font-semibold flex items-center gap-1">
                        <KeyRound className="w-3.5 h-3.5 text-google-red" />
                        <span>Volunteer Crew Passphrase *</span>
                      </label>
                      <span className="text-[10px] font-mono text-gray-400">
                        Hashed SHA-256
                      </span>
                    </div>
                    <div className="relative">
                      <input
                        type={showPassphrase ? 'text' : 'password'}
                        required
                        value={volunteerPassphrase}
                        onChange={(e) => setVolunteerPassphrase(e.target.value)}
                        placeholder="Enter secret crew passphrase"
                        className="w-full bg-white text-gray-900 text-xs font-mono px-3.5 py-2.5 pr-10 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-google-red"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassphrase(!showPassphrase)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                        aria-label={showPassphrase ? 'Hide passphrase' : 'Show passphrase'}
                      >
                        {showPassphrase ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-mono text-gray-700 font-semibold block mb-1">
                      Volunteer Team / Role *
                    </label>
                    <select
                      value={volunteerRole}
                      onChange={(e) => setVolunteerRole(e.target.value)}
                      className="w-full bg-white text-gray-900 text-xs px-3.5 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-google-red"
                    >
                      <option value="Volunteer Lead — Attendee Experience & Registration">
                        Volunteer Lead — Attendee Experience & Registration
                      </option>
                      <option value="Volunteer Lead — Technical Operations & AV">
                        Volunteer Lead — Technical Operations & AV
                      </option>
                      <option value="Volunteer Lead — Workshop Labs & Developer Showcase">
                        Volunteer Lead — Workshop Labs & Developer Showcase
                      </option>
                      <option value="Speaker Coordination & Stage Hospitality Crew">
                        Speaker Coordination & Stage Hospitality Crew
                      </option>
                      <option value="Community & Digital Media Production Crew">
                        Community & Digital Media Production Crew
                      </option>
                      <option value="DevFest 2026 Core Volunteer Crew">
                        DevFest 2026 Core Volunteer Crew
                      </option>
                    </select>
                  </div>

                  {errorMessage && (
                    <div className="bg-red-50 text-google-red p-3 rounded-xl border border-red-200 text-xs flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-google-red hover:bg-red-700 text-white font-semibold py-3 px-4 rounded-xl text-xs sm:text-sm shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Verifying Crew Passphrase...</span>
                      </>
                    ) : (
                      <>
                        <KeyRound className="w-4 h-4" />
                        <span>Verify Passphrase & Load Volunteer Certificate</span>
                      </>
                    )}
                  </button>
                </form>

                <div className="pt-2 text-center border-t border-gray-200/80">
                  <a
                    href="mailto:gdgcloudtoronto@gmail.com?subject=Volunteer%20Certificate%20Inquiry"
                    className="text-xs text-gray-500 hover:text-google-red flex items-center justify-center gap-1 font-mono transition-colors"
                  >
                    <span>Question about volunteer hours? Contact Organizer Team</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </>
            )}

            {/* 4. SPEAKER CERTIFICATE FORM */}
            {activeTab === 'SPEAKER' && (
              <>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-mono font-bold uppercase text-amber-800 flex items-center gap-1">
                      <Mic className="w-3.5 h-3.5 text-google-yellow" /> SPEAKER CREDENTIAL LOOKUP
                    </span>
                    <span className="text-[10px] font-mono bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full">
                      ORGANIZER VERIFIED
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">
                    Speaker Certificate
                  </h3>
                  <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                    Enter your Full Name, Email Address, Event Date, and Session Topic exactly as registered with GDG Cloud Toronto to generate your official Speaker Certificate.
                  </p>
                  <div className="mt-3 bg-amber-50/80 border border-amber-200/80 rounded-xl p-3 text-[11px] text-amber-950 space-y-1 leading-relaxed">
                    <p className="font-semibold">Instructions for Speakers:</p>
                    <ul className="list-disc pl-4 space-y-0.5 text-amber-900">
                      <li>
                        <strong>Submission Window:</strong> Submit the{' '}
                        <a
                          href="https://docs.google.com/forms/d/e/1FAIpQLSf2wMoDtP5A8AYnn1MpUMrbzo7NrJW5W7omOJTzTqQIjCOe6A/viewform"
                          target="_blank"
                          rel="noreferrer"
                          className="font-bold underline text-amber-950 hover:text-amber-700 inline-flex items-center gap-0.5"
                        >
                          <span>Speaker Certificate Form</span>
                          <ExternalLink className="w-2.5 h-2.5 inline" />
                        </a>{' '}
                        within <strong>3 days</strong> from the date of the event.
                      </li>
                      <li>Use the exact name, email, date, and topic title from your session confirmation and form submission.</li>
                      <li><strong>Verification Timeline:</strong> Please allow up to <strong>2 days</strong> from your form submission date for organizer review and approval.</li>
                      <li>
                        If your details do not match or your verification is still pending after 2 days, please contact{' '}
                        <a
                          href="mailto:gdgcloudtoronto@gmail.com?subject=Speaker%20Certificate%20Verification"
                          className="font-semibold underline hover:text-amber-700"
                        >
                          gdgcloudtoronto@gmail.com
                        </a>
                        .
                      </li>
                    </ul>
                  </div>
                </div>

                <form onSubmit={handleVerifySpeaker} className="space-y-4">
                  <div>
                    <label className="text-xs font-mono text-gray-700 font-semibold block mb-1 flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-google-blue" />
                      <span>Full Name *</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={speakerName}
                      onChange={(e) => setSpeakerName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full bg-white text-gray-900 text-xs px-3.5 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-mono text-gray-700 font-semibold block mb-1 flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5 text-google-red" />
                      <span>Email Address *</span>
                    </label>
                    <input
                      type="email"
                      required
                      value={speakerEmail}
                      onChange={(e) => setSpeakerEmail(e.target.value)}
                      placeholder="speaker@example.com"
                      className="w-full bg-white text-gray-900 text-xs px-3.5 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-mono text-gray-700 font-semibold block mb-1 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-google-green" />
                      <span>Event Date *</span>
                    </label>
                    <input
                      type="date"
                      required
                      value={speakerEventDate}
                      onChange={(e) => setSpeakerEventDate(e.target.value)}
                      className="w-full bg-white text-gray-900 text-xs font-mono px-3.5 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-mono text-gray-700 font-semibold block mb-1 flex items-center gap-1">
                      <MessageSquare className="w-3.5 h-3.5 text-amber-600" />
                      <span>Topic *</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={speakerTopic}
                      onChange={(e) => setSpeakerTopic(e.target.value)}
                      placeholder="Enter your talk or workshop topic"
                      className="w-full bg-white text-gray-900 text-xs px-3.5 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  {errorMessage && (
                    <div className="bg-red-50 text-google-red p-3 rounded-xl border border-red-200 text-xs flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <p className="font-semibold">{errorMessage}</p>
                        <p className="text-[11px] text-red-700">
                          Please double-check your entries. If the issue persists or your record is awaiting approval, contact{' '}
                          <a
                            href="mailto:gdgcloudtoronto@gmail.com?subject=Speaker%20Certificate%20Verification"
                            className="font-bold underline hover:text-red-900"
                          >
                            gdgcloudtoronto@gmail.com
                          </a>
                          .
                        </p>
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-amber-600 hover:bg-amber-700 text-white font-semibold py-3 px-4 rounded-xl text-xs sm:text-sm shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Verifying Speaker Record...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4" />
                        <span>Verify & Load Speaker Certificate</span>
                      </>
                    )}
                  </button>
                </form>

                <div className="pt-2 text-center border-t border-gray-200/80">
                  <a
                    href="mailto:gdgcloudtoronto@gmail.com?subject=Speaker%20Certificate%20Inquiry"
                    className="text-xs text-gray-500 hover:text-amber-700 flex items-center justify-center gap-1 font-mono transition-colors"
                  >
                    <span>Need help with speaker verification? Contact gdgcloudtoronto@gmail.com</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </>
            )}

            {/* 5. APPRECIATION FOR SPONSORS FORM */}
            {activeTab === 'SPONSOR' && (
              <>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-mono font-bold uppercase text-indigo-800 flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5 text-indigo-600" /> SPONSOR APPRECIATION
                    </span>
                    <span className="text-[10px] font-mono bg-indigo-100 text-indigo-800 font-bold px-2 py-0.5 rounded-full">
                      ORGANIZER VERIFIED
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">
                    Appreciation for Sponsors
                  </h3>
                  <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                    Recognize and thank individuals, businesses, or organizations supporting GDG Cloud Toronto events and initiatives.
                  </p>
                  <div className="mt-3 bg-indigo-50/80 border border-indigo-200/80 rounded-xl p-3 text-[11px] text-indigo-950 space-y-1 leading-relaxed">
                    <p className="font-semibold">Instructions for Sponsors &amp; Partners:</p>
                    <ul className="list-disc pl-4 space-y-0.5 text-indigo-900">
                      <li>
                        <strong>Submission Window:</strong> Submit the{' '}
                        <a
                          href="https://docs.google.com/forms/d/e/1FAIpQLSeOKwmr1RRWA63QmKl9QzZTt8dGJDxnTx5-D_YMm9gBjRd-xQ/viewform?usp=dialog"
                          target="_blank"
                          rel="noreferrer"
                          className="font-bold underline text-indigo-950 hover:text-indigo-700 inline-flex items-center gap-0.5"
                        >
                          <span>Sponsor Appreciation Form</span>
                          <ExternalLink className="w-2.5 h-2.5 inline" />
                        </a>{' '}
                        within <strong>3 days</strong> from the date of the event.
                      </li>
                      <li>Enter the exact Organization Name, Recipient Email Address, and Event Date from your form submission.</li>
                      <li><strong>Verification Timeline:</strong> Please allow up to <strong>2 days</strong> from your form submission date for organizer review and approval.</li>
                    </ul>
                  </div>
                </div>

                <form onSubmit={handleVerifySponsor} className="space-y-4">
                  <div>
                    <label className="text-xs font-mono text-gray-700 font-semibold block mb-1 flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Organization Name *</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={sponsorOrgName}
                      onChange={(e) => setSponsorOrgName(e.target.value)}
                      placeholder="Enter organization or sponsor name"
                      className="w-full bg-white text-gray-900 text-xs px-3.5 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-mono text-gray-700 font-semibold block mb-1 flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5 text-google-red" />
                      <span>Recipient Email Address *</span>
                    </label>
                    <input
                      type="email"
                      required
                      value={sponsorEmail}
                      onChange={(e) => setSponsorEmail(e.target.value)}
                      placeholder="partner@organization.com"
                      className="w-full bg-white text-gray-900 text-xs px-3.5 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-mono text-gray-700 font-semibold block mb-1 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-google-green" />
                      <span>Event Date *</span>
                    </label>
                    <input
                      type="date"
                      required
                      value={sponsorEventDate}
                      onChange={(e) => setSponsorEventDate(e.target.value)}
                      className="w-full bg-white text-gray-900 text-xs font-mono px-3.5 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  {errorMessage && (
                    <div className="bg-red-50 text-google-red p-3 rounded-xl border border-red-200 text-xs flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <p className="font-semibold">{errorMessage}</p>
                        <p className="text-[11px] text-red-700">
                          Please double-check your entries. If the issue persists or your submission is awaiting approval, contact{' '}
                          <a
                            href="mailto:gdgcloudtoronto@gmail.com?subject=Sponsor%20Appreciation%20Certificate%20Verification"
                            className="font-bold underline hover:text-red-900"
                          >
                            gdgcloudtoronto@gmail.com
                          </a>
                          .
                        </p>
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-4 rounded-xl text-xs sm:text-sm shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Verifying Sponsor Record...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4" />
                        <span>Verify &amp; Load Sponsor Certificate</span>
                      </>
                    )}
                  </button>
                </form>

                <div className="pt-2 text-center border-t border-gray-200/80">
                  <a
                    href="mailto:gdgcloudtoronto@gmail.com?subject=Sponsor%20Appreciation%20Certificate%20Inquiry"
                    className="text-xs text-gray-500 hover:text-indigo-700 flex items-center justify-center gap-1 font-mono transition-colors"
                  >
                    <span>Need help with sponsor verification? Contact gdgcloudtoronto@gmail.com</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </>
            )}
          </div>

          {/* Right: Certificate Preview Card */}
          <div className="lg:col-span-7 bg-white rounded-3xl border-2 border-gray-200 shadow-google-card p-6 sm:p-8 min-h-[480px] flex flex-col justify-between">
            {verifiedRecord &&
              (activeTab === 'CONFERENCE' || activeTab === 'VOLUNTEER') &&
              renderConferenceOrVolunteerPreview(verifiedRecord)}

            {verifiedWorkshop &&
              activeTab === 'WORKSHOP_COMPLETION' &&
              renderWorkshopCompletionPreview(verifiedWorkshop)}

            {verifiedSpeaker &&
              activeTab === 'SPEAKER' &&
              renderSpeakerPreview(verifiedSpeaker)}

            {verifiedSponsor &&
              activeTab === 'SPONSOR' &&
              renderSponsorPreview(verifiedSponsor)}

            {!verifiedRecord && !verifiedWorkshop && !verifiedSpeaker && !verifiedSponsor && (
              <div className="flex flex-col items-center justify-center text-center p-8 space-y-3 my-auto">
                <div className="p-4 bg-gray-100 rounded-full text-gray-400">
                  <FileCheck className="w-10 h-10" />
                </div>
                <h4 className="font-bold text-base text-gray-800">
                  {activeTab === 'CONFERENCE' &&
                    'DevFest Conference Participant Certificate'}
                  {activeTab === 'WORKSHOP_COMPLETION' &&
                    'Workshop Completion Certificate'}
                  {activeTab === 'VOLUNTEER' &&
                    'Volunteer Leadership Certificate'}
                  {activeTab === 'SPEAKER' &&
                    'Speaker Appreciation Certificate'}
                  {activeTab === 'SPONSOR' &&
                    'Certificate of Appreciation for Sponsors'}
                </h4>
                <p className="text-xs text-gray-500 max-w-sm">
                  {activeTab === 'CONFERENCE' &&
                    'Enter your registered Eventbrite email address and Order Number on the left to verify attendance and generate your official Certificate PDF.'}
                  {activeTab === 'WORKSHOP_COMPLETION' &&
                    'Enter your Full Name, Email Address, and Eventbrite Order Number on the left to verify your approved workshop completion and download, print, or share on LinkedIn.'}
                  {activeTab === 'VOLUNTEER' &&
                    'Enter your full name and Volunteer Crew Passphrase on the left to generate your verified Volunteer Leadership Certificate.'}
                  {activeTab === 'SPEAKER' &&
                    'Enter your Full Name, Email, Event Date, and Session Topic on the left to verify your organizer-approved speaker record and generate your Speaker Certificate.'}
                  {activeTab === 'SPONSOR' &&
                    'Enter your Organization Name, Recipient Email Address, and Event Date on the left to verify your organizer-approved sponsorship and generate your Appreciation Certificate.'}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
