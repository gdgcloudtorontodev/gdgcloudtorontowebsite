import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { 
  Sparkles, 
  Clock, 
  MapPin, 
  ChevronUp, 
  ChevronDown, 
  Pause, 
  Play, 
  ExternalLink, 
  CheckCircle2, 
  ArrowRight,
  Mic,
  Tag
} from 'lucide-react';
import { LinkedinIcon, GithubIcon } from '../ui/BrandIcons';
import { SPEAKERS } from '../../data/speakers';
import { Speaker } from '../../types';

const SLIDE_DURATION = 5500; // 5.5 seconds per speaker profile
const TRANSITION_DURATION = 800; // 800ms smooth scroll animation

export const SpeakerSpotlightCard: React.FC = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const totalSpeakers = SPEAKERS.length;

  // Extended list with clone of first item for continuous upward scroll loop
  const extendedSpeakers = useMemo(() => [...SPEAKERS, SPEAKERS[0]], []);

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
    setCurrentIndex((prev) => (prev === 0 ? totalSpeakers - 1 : prev - 1));
  }, [isTransitioning, totalSpeakers]);

  const goToIndex = (idx: number) => {
    if (isTransitioning || idx === currentIndex) return;
    setIsTransitioning(true);
    setProgress(0);
    setCurrentIndex(idx);
  };

  // Handle continuous loop wrap-around without snapping backwards
  useEffect(() => {
    if (currentIndex === totalSpeakers) {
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
  }, [currentIndex, totalSpeakers]);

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
  const displayIndex = currentIndex % totalSpeakers;
  const currentSpeaker = SPEAKERS[displayIndex];

  const getCategoryTheme = (category: string) => {
    switch (category) {
      case 'Keynote':
        return {
          badge: 'bg-amber-50 text-amber-700 border-amber-200/80',
          dot: 'bg-google-yellow',
          accent: 'text-amber-700',
        };
      case 'AI & Agents':
        return {
          badge: 'bg-blue-50 text-google-blue-dark border-blue-200/80',
          dot: 'bg-google-blue',
          accent: 'text-google-blue',
        };
      case 'Cloud Architecture':
        return {
          badge: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
          dot: 'bg-google-green',
          accent: 'text-google-green',
        };
      case 'Quantum & Compute':
        return {
          badge: 'bg-purple-50 text-purple-700 border-purple-200/80',
          dot: 'bg-purple-600',
          accent: 'text-purple-700',
        };
      case 'Infrastructure':
        return {
          badge: 'bg-red-50 text-google-red border-red-200/80',
          dot: 'bg-google-red',
          accent: 'text-google-red',
        };
      case 'Community':
        return {
          badge: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
          dot: 'bg-indigo-600',
          accent: 'text-indigo-700',
        };
      default:
        return {
          badge: 'bg-gray-100 text-gray-700 border-gray-200',
          dot: 'bg-gray-400',
          accent: 'text-gray-700',
        };
    }
  };

  const handleScrollToSpeakers = (e: React.MouseEvent) => {
    e.preventDefault();
    const elem = document.getElementById('confirmed-speakers') || document.getElementById('speakers');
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
      <div className="flex items-center justify-between gap-1 pb-2 mb-1.5 border-b border-gray-100 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="w-2 h-2 rounded-full bg-google-green animate-pulse shrink-0"></span>
          <div className="min-w-0">
            <h3 className="font-extrabold text-[11px] xl:text-xs text-gray-900 tracking-tight truncate flex items-center gap-1">
              <span>Featured</span>
              <span className="font-mono text-[10px] text-gray-400 font-semibold">
                ({String(displayIndex + 1).padStart(2, '0')}/{String(totalSpeakers).padStart(2, '0')})
              </span>
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Pause / Live indicator badge */}
          <button
            type="button"
            onClick={() => setIsPaused(!isPaused)}
            title={isPaused ? "Resume auto-scroll" : "Pause auto-scroll"}
            className="flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9.5px] font-mono font-semibold transition-colors bg-gray-100 hover:bg-gray-200 text-gray-600"
          >
            {isPaused ? (
              <>
                <Pause className="w-2.5 h-2.5 text-amber-600" />
                <span className="hidden xl:inline">Paused</span>
              </>
            ) : (
              <>
                <Play className="w-2.5 h-2.5 text-google-green fill-google-green" />
                <span className="hidden xl:inline">Live</span>
              </>
            )}
          </button>

          <a 
            href="#confirmed-speakers" 
            onClick={handleScrollToSpeakers}
            className="text-[10px] font-mono text-google-blue hover:underline font-semibold shrink-0"
          >
            All Bios →
          </a>
        </div>
      </div>

      {/* Main Single Profile Viewport (Slow vertical transition container) */}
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
          {extendedSpeakers.map((speaker, idx) => {
            const theme = getCategoryTheme(speaker.category);
            const isClone = idx === totalSpeakers;
            
            return (
              <div
                key={`spotlight-${speaker.id}-${idx}`}
                className="h-full shrink-0 flex flex-col justify-between py-0.5 px-0.5 overflow-hidden"
              >
                {/* 1. Category & Track Metadata Header */}
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full border uppercase tracking-wider flex items-center gap-1 whitespace-nowrap ${theme.badge}`}>
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${theme.dot}`}></span>
                    {speaker.category}
                  </span>
                  <span className="text-[9px] font-mono font-semibold text-gray-400 bg-white px-2 py-0.5 rounded-md border border-gray-200/80 whitespace-nowrap">
                    {speaker.sessionType}
                  </span>
                </div>

                {/* 2. Speaker Photo & Details Below */}
                <div 
                  className="flex flex-col items-center text-center cursor-pointer group/card"
                  onClick={handleScrollToSpeakers}
                >
                  <div className="relative shrink-0 mb-1.5">
                    <img
                      src={speaker.photo}
                      alt={speaker.name}
                      className="w-28 h-28 sm:w-[140px] sm:h-[140px] rounded-3xl object-cover border-3 border-white shadow-xl ring-4 ring-gray-100 group-hover/card:scale-105 transition-transform"
                    />
                    <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-google-green border-2 border-white shadow-xs"></span>
                  </div>

                  {/* Name and Details Below Photo */}
                  <div className="w-full space-y-1">
                    <h4 className="font-extrabold text-base sm:text-lg lg:text-xl text-gray-900 group-hover/card:text-google-blue transition-colors leading-tight">
                      {speaker.name}
                    </h4>
                    <div className="flex items-center justify-center gap-1.5 text-xs">
                      <span className="font-bold text-google-blue-dark">
                        {speaker.organization}
                      </span>
                      <span className="text-gray-300">•</span>
                      <span className="text-gray-600 font-medium truncate max-w-[220px]">
                        {speaker.role}
                      </span>
                    </div>

                    {/* Direct verified LinkedIn page link for this speaker */}
                    {speaker.socials?.linkedin && (
                      <div className="flex items-center justify-center gap-2 pt-1">
                        <a
                          href={speaker.socials.linkedin}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white bg-[#0A66C2] hover:bg-[#004182] px-3.5 py-1 rounded-full shadow-xs transition-colors"
                          title={`View ${speaker.name}'s Profile on LinkedIn`}
                        >
                          <LinkedinIcon size={12} className="text-white" />
                          <span>{speaker.name.split(' ')[0]} on LinkedIn</span>
                        </a>
                        {speaker.socials?.github && (
                          <a
                            href={speaker.socials.github}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-gray-700 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 px-2.5 py-1 rounded-full transition-colors"
                            title={`View ${speaker.name}'s GitHub`}
                          >
                            <GithubIcon size={12} />
                            <span>GitHub</span>
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* 3. Session Focus Box */}
                <div 
                  className="bg-white p-2 sm:p-2.5 rounded-2xl border border-gray-200/90 shadow-2xs space-y-1 mb-1 cursor-pointer hover:border-google-blue/50 transition-colors"
                  onClick={handleScrollToSpeakers}
                >
                  <div className="flex items-center justify-between text-[9.5px] font-mono text-gray-500">
                    <span className="flex items-center gap-1 text-google-blue font-semibold truncate">
                      <Clock className="w-3 h-3 text-google-blue shrink-0" />
                      <span>{speaker.timeSlot}</span>
                    </span>
                    <span className="flex items-center gap-1 text-gray-400 shrink-0">
                      <MapPin className="w-3 h-3 text-google-red shrink-0" />
                      <span className="truncate max-w-[100px]">
                        {speaker.room.replace('Track 1 — ', '')}
                      </span>
                    </span>
                  </div>

                  <h5 className="font-bold text-xs text-gray-900 line-clamp-2 leading-snug">
                    "{speaker.sessionTitle}"
                  </h5>
                </div>

                {/* 4. Bio Snippet */}
                <p className="text-[10.5px] text-gray-600 leading-snug line-clamp-2 italic mb-1 px-1">
                  "{speaker.bio}"
                </p>

                {/* 5. Key Expertise Pills */}
                <div className="flex flex-wrap gap-1 mb-1 px-0.5">
                  {speaker.expertise.slice(0, 3).map((tag, tIdx) => (
                    <span
                      key={`tag-${speaker.id}-${tIdx}`}
                      className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-white border border-gray-200 text-gray-700 font-medium"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>

                {/* 6. Quick Action Button */}
                <button
                  type="button"
                  onClick={handleScrollToSpeakers}
                  className="w-full bg-gray-50 hover:bg-google-blue hover:text-white text-gray-700 text-xs font-bold py-1.5 px-3 rounded-xl border border-gray-200 hover:border-google-blue transition-all flex items-center justify-center gap-1.5 group/btn shrink-0"
                >
                  <span>Explore Speaker Session</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-1 transition-transform" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive Footer & Navigation Controls */}
      <div className="pt-2.5 mt-2 border-t border-gray-100 shrink-0 space-y-2">
        {/* Progress indicators: 4 clickable pill bars */}
        <div className="flex items-center gap-1.5">
          {SPEAKERS.map((sp, idx) => {
            const isActive = displayIndex === idx;
            return (
              <button
                key={`nav-dot-${sp.id}`}
                type="button"
                onClick={() => goToIndex(idx)}
                className={`flex-1 h-1.5 rounded-full overflow-hidden transition-all relative ${
                  isActive ? 'bg-gray-200' : 'bg-gray-100 hover:bg-gray-200'
                }`}
                title={`Go to ${sp.name}`}
              >
                {isActive && (
                  <div
                    className="h-full bg-google-blue rounded-full transition-all duration-75"
                    style={{ width: `${progress}%` }}
                  ></div>
                )}
              </button>
            );
          })}
        </div>

        {/* Bottom Bar: Status, Chevrons & Full Roster Link */}
        <div className="flex items-center justify-between text-[11px] font-mono text-gray-500">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-google-green" />
            <span className="text-[10px] text-gray-600 font-semibold">
              Live Roster
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={goToPrev}
              disabled={isTransitioning}
              className="p-1 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-900 transition-colors disabled:opacity-40"
              title="Previous Speaker"
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={goToNext}
              disabled={isTransitioning}
              className="p-1 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-900 transition-colors disabled:opacity-40"
              title="Next Speaker"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            <span className="text-gray-300 mx-0.5">|</span>

            <a 
              href="#confirmed-speakers" 
              onClick={handleScrollToSpeakers}
              className="text-google-blue hover:underline font-semibold text-[10px] ml-1"
            >
              All Speakers →
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
