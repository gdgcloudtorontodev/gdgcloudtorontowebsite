import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Globe, 
  Bot, 
  Layers, 
  Calendar, 
  MapPin, 
  Ticket, 
  ExternalLink, 
  Clock, 
  Users, 
  CheckCircle2,
  Building2,
  Mic,
  Heart,
  FileCheck
} from 'lucide-react';
import { EVENT_DATA } from '../../data/event';
import { SPEAKERS } from '../../data/speakers';
import { PARTNERS } from '../../data/partners';
import { SpeakerSpotlightCard } from './SpeakerSpotlightCard';
import { SponsorSpotlightCard } from './SponsorSpotlightCard';

interface HeroProps {
  onRegisterClick?: () => void;
  onOpenCertificatePortal?: () => void;
}

export const Hero: React.FC<HeroProps> = ({ onOpenCertificatePortal }) => {
  // Live Countdown state for Friday, December 11, 2026, 09:30 AM EST
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  useEffect(() => {
    const targetDate = new Date('2026-12-11T09:30:00-05:00').getTime();

    const updateCountdown = () => {
      const now = new Date().getTime();
      const difference = targetDate - now;

      if (difference > 0) {
        const days = Math.floor(difference / (1000 * 60 * 60 * 24));
        const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((difference % (1000 * 60)) / 1000);
        setTimeLeft({ days, hours, minutes, seconds });
      } else {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <section className="relative min-h-[90vh] flex items-center justify-center pt-32 sm:pt-36 pb-12 overflow-hidden bg-gradient-to-b from-white via-[#F8F9FA] to-[#F1F3F4]">
      {/* Background ambient lighting effects */}
      <div className="absolute inset-0 bg-grid-pattern opacity-60 pointer-events-none"></div>
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[500px] bg-gradient-to-br from-google-blue/15 via-google-green/10 to-google-yellow/10 rounded-full blur-3xl pointer-events-none"></div>
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-center">
          
          {/* Left Column: DevFest Featured Speaker Spotlight (Slow Scroll) */}
          <div className="order-2 lg:order-1 lg:col-span-3">
            <SpeakerSpotlightCard />
          </div>

          {/* Middle Column: The DevFest 2026 Main Frame */}
          <div className="order-1 lg:order-2 lg:col-span-6 space-y-4 sm:space-y-5 text-center flex flex-col items-center">
            
            {/* Top Micro Pill */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white shadow-google-subtle border border-[#DADCE0]">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-google-green opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-google-green"></span>
              </span>
              <span className="text-xs font-bold tracking-wider uppercase text-gray-800 font-mono">
                GDG Cloud Toronto • DevFest 2026
              </span>
              <span className="bg-google-blue/10 text-google-blue-dark text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
                FRIDAY, DECEMBER 11, 2026
              </span>
            </div>

            {/* Main Headline */}
            <div className="space-y-1 text-center">
              <h1 className="text-4xl sm:text-5xl xl:text-6xl font-extrabold text-gray-900 tracking-tight leading-[1.06]">
                DEVFEST <span className="text-gradient-google">2026</span>
              </h1>
              <h2 className="text-base sm:text-xl font-semibold text-gray-700 tracking-tight">
                {EVENT_DATA.tagline}
              </h2>
            </div>

            {/* Supporting Description */}
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed max-w-lg mx-auto text-center">
              {EVENT_DATA.subheadline}
            </p>

            {/* Quick Meta Stats (1,500+ Builders, 8 Confirmed Speakers, 150+ Volunteers) */}
            <div className="grid grid-cols-3 gap-2.5 pt-1 max-w-md w-full mx-auto">
              <div className="bg-white p-3 rounded-2xl border border-gray-200 shadow-xs text-center">
                <span className="block text-lg sm:text-2xl font-bold text-gray-900 font-mono">1,500+</span>
                <span className="text-[10px] text-gray-500 font-medium">Builders</span>
              </div>
              <div className="bg-white p-3 rounded-2xl border border-gray-200 shadow-xs text-center">
                <span className="block text-lg sm:text-2xl font-bold text-google-blue font-mono">{SPEAKERS.length}</span>
                <span className="text-[10px] text-gray-500 font-medium">Confirmed Speakers</span>
              </div>
              <div className="bg-white p-3 rounded-2xl border border-gray-200 shadow-xs text-center">
                <span className="block text-lg sm:text-2xl font-bold text-google-red font-mono">150+</span>
                <span className="text-[10px] text-gray-500 font-medium">Volunteers</span>
              </div>
            </div>

            {/* COUNTDOWN TIMER */}
            <div className="bg-white/90 backdrop-blur-sm p-4 rounded-2xl border border-gray-300 shadow-sm max-w-md w-full mx-auto">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-google-blue animate-pulse" />
                  <span>DevFest 2026 Starts In</span>
                </span>
                <span className="text-[10px] font-mono text-gray-400">
                  Dec 11, 2026 • 09:30 AM EST
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2">
                <div className="bg-gray-50 rounded-xl p-2 text-center border border-gray-200">
                  <span className="text-xl sm:text-2xl font-mono font-extrabold text-google-blue block leading-none">
                    {timeLeft.days}
                  </span>
                  <span className="text-[9px] font-mono text-gray-500 uppercase font-semibold mt-1 block">
                    Days
                  </span>
                </div>
                <div className="bg-gray-50 rounded-xl p-2 text-center border border-gray-200">
                  <span className="text-xl sm:text-2xl font-mono font-extrabold text-google-red block leading-none">
                    {String(timeLeft.hours).padStart(2, '0')}
                  </span>
                  <span className="text-[9px] font-mono text-gray-500 uppercase font-semibold mt-1 block">
                    Hours
                  </span>
                </div>
                <div className="bg-gray-50 rounded-xl p-2 text-center border border-gray-200">
                  <span className="text-xl sm:text-2xl font-mono font-extrabold text-google-yellow block leading-none">
                    {String(timeLeft.minutes).padStart(2, '0')}
                  </span>
                  <span className="text-[9px] font-mono text-gray-500 uppercase font-semibold mt-1 block">
                    Mins
                  </span>
                </div>
                <div className="bg-gray-50 rounded-xl p-2 text-center border border-gray-200">
                  <span className="text-xl sm:text-2xl font-mono font-extrabold text-google-green block leading-none">
                    {String(timeLeft.seconds).padStart(2, '0')}
                  </span>
                  <span className="text-[9px] font-mono text-gray-500 uppercase font-semibold mt-1 block">
                    Secs
                  </span>
                </div>
              </div>
            </div>

            {/* CTA Group: Primary Hub Action Buttons */}
            <div className="space-y-2.5 pt-1 w-full max-w-lg mx-auto">
              {/* Row 1: Tickets & Meetup */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
                <a
                  href={EVENT_DATA.registration.eventbriteUrl || 'https://www.eventbrite.ca/e/google-developer-group-devfest-toronto-2026-tickets-2004248355785'}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full sm:w-auto bg-[#D1410C] hover:bg-[#b8380a] text-white font-bold text-xs sm:text-sm px-5 py-3 rounded-2xl shadow-google-elevated transition-all flex items-center justify-center gap-2 transform hover:-translate-y-0.5 animate-ticket-flash"
                >
                  <Ticket className="w-4 h-4 shrink-0" />
                  <span>Get DevFest Tickets</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>

                <a
                  href={EVENT_DATA.socials.meetup}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full sm:w-auto bg-[#E0393E] hover:bg-[#c93136] text-white font-bold text-xs sm:text-sm px-4 py-3 rounded-2xl shadow-google-subtle transition-all flex items-center justify-center gap-2 transform hover:-translate-y-0.5"
                >
                  <Users className="w-4 h-4 shrink-0" />
                  <span>Future Events - Meetup</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              </div>

              {/* Row 2: Become Sponsor, Call for Speaker, Volunteer */}
              <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
                <a
                  href="#sponsors"
                  className="bg-white hover:bg-gray-50 text-gray-800 font-semibold text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 shadow-xs transition-all flex items-center gap-1.5 hover:border-google-blue/50"
                >
                  <Building2 className="w-3.5 h-3.5 text-google-blue" />
                  <span>Become Sponsor</span>
                </a>

                <a
                  href={EVENT_DATA.callForSpeakers?.formUrl || 'https://docs.google.com/forms/d/e/1FAIpQLSevX5omJJKkgAZvVE5ZnNuGfqok0NtCjUYiQPKSSPdqIwB9vA/viewform'}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-white hover:bg-gray-50 text-gray-800 font-semibold text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 shadow-xs transition-all flex items-center gap-1.5 hover:border-google-yellow/70"
                >
                  <Mic className="w-3.5 h-3.5 text-google-yellow" />
                  <span>Call for Speaker</span>
                  <ExternalLink className="w-3 h-3 text-gray-400" />
                </a>

                <a
                  href="#volunteers"
                  className="bg-white hover:bg-gray-50 text-gray-800 font-semibold text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 shadow-xs transition-all flex items-center gap-1.5 hover:border-google-red/50"
                >
                  <Heart className="w-3.5 h-3.5 text-google-red fill-google-red/20" />
                  <span>Volunteer</span>
                </a>
              </div>

              {/* Row 3: Consolidated Get my Certificate Button */}
              <div className="flex items-center justify-center pt-1">
                <a
                  href="#my-certificate"
                  onClick={(e) => {
                    if (onOpenCertificatePortal) {
                      e.preventDefault();
                      onOpenCertificatePortal();
                    }
                  }}
                  title="Get your DevFest Participant, Workshop Completion, Volunteer, or Speaker Certificate"
                  className="bg-white hover:bg-gray-50 text-gray-900 font-bold text-xs sm:text-sm px-5 py-2.5 rounded-xl border border-gray-300 shadow-xs transition-all flex items-center gap-2 hover:border-google-blue"
                >
                  <FileCheck className="w-4 h-4 text-google-blue" />
                  <span>Get my Certificate</span>
                </a>
              </div>
            </div>

            {/* Venue location pill & Bevy link */}
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3 sm:gap-4 text-xs text-gray-500 font-mono">
              <span className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-google-red" />
                {EVENT_DATA.location.venue}, {EVENT_DATA.location.city}
              </span>
              <span>•</span>
              <a
                href={EVENT_DATA.socials.bevy}
                target="_blank"
                rel="noreferrer"
                className="text-google-blue hover:underline flex items-center gap-1 font-semibold"
              >
                <Globe className="w-3.5 h-3.5 text-google-green" />
                <span>Official Bevy Chapter</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </div>
          </div>

          {/* Right Column: DevFest Featured Sponsor Spotlight (Slow Scroll) */}
          <div className="order-3 lg:order-3 lg:col-span-3">
            <SponsorSpotlightCard />
          </div>

        </div>
      </div>
    </section>
  );
};
