import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { 
  Sparkles, 
  ExternalLink, 
  ChevronUp, 
  ChevronDown, 
  Pause, 
  Play, 
  CheckCircle2, 
  ArrowRight,
  Building2,
  HeartHandshake,
  Globe,
  ShieldCheck
} from 'lucide-react';
import { PARTNERS, Partner } from '../../data/partners';
import { EVENT_DATA } from '../../data/event';

const SLIDE_DURATION = 5500; // 5.5 seconds per sponsor profile
const TRANSITION_DURATION = 800; // 800ms smooth scroll animation

export const SponsorSpotlightCard: React.FC = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const totalPartners = PARTNERS.length;

  // Extended list with clone of first item for continuous upward scroll loop
  const extendedPartners = useMemo(() => [...PARTNERS, PARTNERS[0]], []);

  const goToNext = useCallback(() => {
    if (isTransitioning) return;
    setIsTransitioning(true);
    setProgress(0);
    setCurrentIndex((prev) => prev + 1);
  }, [isTransitioning]);

  const goToPrev = useCallback(() => {
    if (isTransitioning) return;
    setIsTransitioning(true);
    setProgress(0);
    setCurrentIndex((prev) => (prev === 0 ? totalPartners - 1 : prev - 1));
  }, [isTransitioning, totalPartners]);

  const goToIndex = (idx: number) => {
    if (isTransitioning || idx === currentIndex) return;
    setIsTransitioning(true);
    setProgress(0);
    setCurrentIndex(idx);
  };

  // Handle continuous loop wrap-around without snapping backwards
  useEffect(() => {
    if (currentIndex === totalPartners) {
      const timer = setTimeout(() => {
        setIsTransitioning(false);
        setCurrentIndex(0);
      }, TRANSITION_DURATION);
      return () => clearTimeout(timer);
    } else {
      const timer = setTimeout(() => {
        setIsTransitioning(false);
      }, TRANSITION_DURATION);
      return () => clearTimeout(timer);
    }
  }, [currentIndex, totalPartners]);

  // Auto-advance timer with progress bar
  useEffect(() => {
    if (isPaused) return;

    const intervalTime = 50;
    const step = (intervalTime / SLIDE_DURATION) * 100;

    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          goToNext();
          return 0;
        }
        return prev + step;
      });
    }, intervalTime);

    return () => clearInterval(interval);
  }, [isPaused, goToNext]);

  // Active display index for indicators (0 to 3)
  const displayIndex = currentIndex % totalPartners;
  const currentPartner = PARTNERS[displayIndex];

  const handleScrollToSponsors = (e: React.MouseEvent) => {
    e.preventDefault();
    const elem = document.getElementById('sponsors');
    if (elem) {
      elem.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div 
      className="bg-white rounded-3xl p-3.5 sm:p-4 border border-gray-200 shadow-md relative overflow-hidden flex flex-col h-[520px] sm:h-[580px] lg:h-[650px] group select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Top Header */}
      <div className="flex items-center justify-between gap-1 pb-2.5 mb-2 border-b border-gray-100 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-3.5 h-3.5 text-google-yellow shrink-0" />
          <div className="min-w-0">
            <h3 className="font-extrabold text-xs sm:text-sm text-gray-900 tracking-tight truncate flex items-center gap-1.5">
              <span>Featured Sponsor</span>
              <span className="font-mono text-[10px] text-gray-400 font-semibold">
                (0{displayIndex + 1}/0{totalPartners})
              </span>
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Pause / Live indicator badge */}
          <button
            type="button"
            onClick={() => setIsPaused(!isPaused)}
            title={isPaused ? "Resume auto-scroll" : "Pause auto-scroll"}
            className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-mono font-semibold transition-colors bg-gray-100 hover:bg-gray-200 text-gray-600"
          >
            {isPaused ? (
              <>
                <Pause className="w-2.5 h-2.5 text-amber-600" />
                <span className="hidden sm:inline">Paused</span>
              </>
            ) : (
              <>
                <Play className="w-2.5 h-2.5 text-google-green fill-google-green" />
                <span className="hidden sm:inline">Live</span>
              </>
            )}
          </button>

          <a 
            href="#sponsors" 
            onClick={handleScrollToSponsors}
            className="text-[10.5px] font-mono text-google-blue hover:underline font-semibold shrink-0"
          >
            Join →
          </a>
        </div>
      </div>

      {/* Main Single Sponsor Viewport (Slow vertical transition container) */}
      <div 
        ref={containerRef}
        className="relative flex-1 overflow-hidden rounded-2xl bg-gradient-to-b from-gray-50/70 via-white to-gray-50/40 p-2 sm:p-2.5 border border-gray-100"
      >
        {/* Subtle top/bottom gradient depth mask */}
        <div className="absolute top-0 left-0 right-0 h-4 bg-gradient-to-b from-white/80 to-transparent z-10 pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 right-0 h-4 bg-gradient-to-t from-white/80 to-transparent z-10 pointer-events-none"></div>

        {/* Sliding Track */}
        <div 
          className="h-full flex flex-col"
          style={{
            transform: `translateY(-${currentIndex * 100}%)`,
            transition: isTransitioning 
              ? `transform ${TRANSITION_DURATION}ms cubic-bezier(0.22, 1, 0.36, 1)` 
              : 'none',
          }}
        >
          {extendedPartners.map((partner, idx) => {
            return (
              <div
                key={`sponsor-spotlight-${partner.name}-${idx}`}
                className="h-full shrink-0 flex flex-col justify-between py-1 px-0.5 overflow-hidden"
              >
                {/* 1. Category & Partnership Tier Header */}
                <div className="flex items-center justify-between gap-1 mb-2">
                  <span 
                    className="text-[9.5px] sm:text-[10px] font-mono font-bold px-2 py-0.5 rounded-full text-white uppercase tracking-wider flex items-center gap-1.5 shadow-2xs"
                    style={{ backgroundColor: partner.accentColor }}
                  >
                    <Building2 className="w-3 h-3" />
                    <span>{partner.category}</span>
                  </span>
                  <span className="text-[9.5px] sm:text-[10px] font-mono font-semibold text-gray-500 bg-white px-2 py-0.5 rounded-md border border-gray-200/80 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-google-green" />
                    <span>Official Partner</span>
                  </span>
                </div>

                {/* 2. Sponsor Emblem (162px size matching speaker scroll) & Details Below */}
                <div 
                  className="flex flex-col items-center text-center cursor-pointer group/card my-1"
                  onClick={() => window.open(partner.website, '_blank', 'noopener,noreferrer')}
                >
                  {/* Emblem sized for crisp display of sponsor logos and monograms */}
                  <div className="relative shrink-0 mb-2">
                    {partner.logoUrl ? (
                      <div
                        className="w-48 h-28 sm:w-[224px] sm:h-[132px] rounded-3xl p-4 flex items-center justify-center shadow-xl border-3 border-white ring-4 ring-gray-100 group-hover/card:scale-105 transition-transform relative overflow-hidden"
                        style={{ backgroundColor: partner.logoBg || '#FFFFFF' }}
                      >
                        <img
                          src={partner.logoUrl}
                          alt={partner.name}
                          className="w-full h-full object-contain"
                          loading="lazy"
                        />
                      </div>
                    ) : (
                      <div 
                        className="w-32 h-32 sm:w-[162px] sm:h-[162px] rounded-3xl p-4 flex flex-col items-center justify-center text-center shadow-xl border-3 border-white ring-4 ring-gray-100 group-hover/card:scale-105 transition-transform relative overflow-hidden bg-white"
                      >
                        {/* Ambient background glow matching partner accent color */}
                        <div 
                          className="absolute inset-0 opacity-10 pointer-events-none"
                          style={{ backgroundColor: partner.accentColor }}
                        ></div>
                        
                        <div 
                          className="w-10 h-10 rounded-2xl flex items-center justify-center text-white mb-2 shadow-sm shrink-0"
                          style={{ backgroundColor: partner.accentColor }}
                        >
                          <Building2 className="w-5 h-5" />
                        </div>

                        <span 
                          className="font-black text-sm sm:text-base leading-tight tracking-tight px-1 line-clamp-2"
                          style={{ color: partner.accentColor }}
                        >
                          {partner.logoText || partner.name}
                        </span>
                      </div>
                    )}

                    <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-google-yellow border-2 border-white shadow-xs flex items-center justify-center">
                      <span className="w-1.5 h-1.5 rounded-full bg-white"></span>
                    </span>
                  </div>

                  {/* Name and Details Below Emblem */}
                  <div className="w-full space-y-1">
                    <h4 className="font-extrabold text-base sm:text-lg lg:text-xl text-gray-900 group-hover/card:text-google-blue transition-colors leading-tight px-1">
                      {partner.name}
                    </h4>

                    {/* Direct verified website link button */}
                    <div className="flex items-center justify-center gap-2 pt-1">
                      <a
                        href={partner.website}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white bg-google-blue hover:bg-google-blue-dark px-3.5 py-1 rounded-full shadow-xs transition-colors"
                        title={`Visit ${partner.name} Official Website`}
                      >
                        <Globe size={12} className="text-white" />
                        <span>Visit Official Site</span>
                        <ExternalLink size={10} className="text-blue-100" />
                      </a>
                    </div>
                  </div>
                </div>

                {/* 3. Description Focus Box */}
                <div 
                  className="bg-white p-2.5 sm:p-3 rounded-2xl border border-gray-200/90 shadow-2xs space-y-1 cursor-pointer hover:border-google-blue/50 transition-colors text-center"
                  onClick={() => window.open(partner.website, '_blank', 'noopener,noreferrer')}
                >
                  <span className="text-[10px] font-mono font-bold text-gray-400 uppercase tracking-wider block">
                    PARTNERSHIP FOCUS
                  </span>
                  <p className="text-[11px] sm:text-[11.5px] text-gray-700 font-medium leading-relaxed line-clamp-3">
                    "{partner.description}"
                  </p>
                </div>

                {/* 4. Ecosystem Alliance Tags */}
                <div className="flex flex-wrap justify-center gap-1 mb-1 px-0.5">
                  <span className="text-[9px] sm:text-[9.5px] font-mono px-2 py-0.5 rounded-full bg-white border border-gray-200 text-gray-700 font-medium">
                    #DevFest2026
                  </span>
                  <span className="text-[9px] sm:text-[9.5px] font-mono px-2 py-0.5 rounded-full bg-white border border-gray-200 text-gray-700 font-medium">
                    #{partner.category}
                  </span>
                  <span className="text-[9px] sm:text-[9.5px] font-mono px-2 py-0.5 rounded-full bg-white border border-gray-200 text-gray-700 font-medium">
                    #TechAlliance
                  </span>
                </div>

                {/* 5. Quick Action Button */}
                <a
                  href={partner.website}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full bg-gray-50 hover:bg-google-blue hover:text-white text-gray-700 text-xs font-bold py-2 px-3 rounded-xl border border-gray-200 hover:border-google-blue transition-all flex items-center justify-center gap-1.5 group/btn"
                >
                  <span>Explore Partner Details</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-1 transition-transform" />
                </a>
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive Footer & Navigation Controls */}
      <div className="pt-2.5 mt-2 border-t border-gray-100 shrink-0 space-y-2">
        {/* Progress indicators: 4 clickable pill bars */}
        <div className="flex items-center gap-1.5">
          {PARTNERS.map((p, idx) => {
            const isActive = displayIndex === idx;
            return (
              <button
                key={`sponsor-nav-dot-${p.name}`}
                type="button"
                onClick={() => goToIndex(idx)}
                className={`flex-1 h-1.5 rounded-full overflow-hidden transition-all relative ${
                  isActive ? 'bg-gray-200' : 'bg-gray-100 hover:bg-gray-200'
                }`}
                title={`Go to ${p.name}`}
              >
                {isActive && (
                  <div
                    className="h-full bg-google-yellow rounded-full transition-all duration-75"
                    style={{ width: `${progress}%` }}
                  ></div>
                )}
              </button>
            );
          })}
        </div>

        {/* Bottom Bar: Status, Chevrons & Become Sponsor Link */}
        <div className="flex items-center justify-between text-[11px] font-mono text-gray-500">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-google-yellow" />
            <span className="text-[10px] text-gray-600 font-semibold">
              Ecosystem Alliance
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={goToPrev}
              disabled={isTransitioning}
              className="p-1 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-900 transition-colors disabled:opacity-40"
              title="Previous Sponsor"
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={goToNext}
              disabled={isTransitioning}
              className="p-1 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-900 transition-colors disabled:opacity-40"
              title="Next Sponsor"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            <span className="text-gray-300 mx-0.5">|</span>

            <a 
              href="#sponsors" 
              onClick={handleScrollToSponsors}
              className="text-google-green hover:underline font-semibold text-[10px] ml-1"
            >
              Become Sponsor →
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
