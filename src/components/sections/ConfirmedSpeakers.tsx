import React, { useState } from 'react';
import {
  Sparkles,
  Mic,
  Maximize2,
  X,
  Building2,
  Calendar,
  MapPin,
  CheckCircle2,
} from 'lucide-react';
import {
  CONFIRMED_SPEAKERS_2026,
  ConfirmedSpeaker2026,
} from '../../data/confirmedSpeakers';

export const ConfirmedSpeakers: React.FC = () => {
  const [selectedTrack, setSelectedTrack] = useState<string>('ALL');
  const [selectedSpeaker, setSelectedSpeaker] =
    useState<ConfirmedSpeaker2026 | null>(null);

  const tracks = ['ALL', 'Keynote', 'AI & Agents', 'Interfaces & UX', 'Applied AI', 'Quantum & Security'];

  const filteredSpeakers =
    selectedTrack === 'ALL'
      ? CONFIRMED_SPEAKERS_2026
      : CONFIRMED_SPEAKERS_2026.filter((s) => s.track === selectedTrack);

  return (
    <section
      id="confirmed-speakers"
      className="py-24 bg-[#F8F9FA] border-t border-gray-200 relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-google-blue/10 border border-google-blue/20 mb-3">
              <Sparkles className="w-3.5 h-3.5 text-google-blue" />
              <span className="text-xs font-mono font-bold tracking-widest text-google-blue-dark uppercase">
                DEVFEST TORONTO, ON • OFFICIAL 2026 LINEUP
              </span>
            </div>
            <h2 className="text-3xl sm:text-5xl font-extrabold text-gray-900 tracking-tight">
              CONFIRMED SPEAKERS FOR DEVFEST 2026
            </h2>
            <p className="text-sm sm:text-base text-gray-600 max-w-2xl mt-2 leading-relaxed">
              Meet the keynote leaders, Google Developer Experts, Cloud Advocates, and industry founders speaking live at GDG Cloud Toronto DevFest 2026.
            </p>
          </div>

          {/* Track Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {tracks.map((track) => (
              <button
                key={track}
                type="button"
                onClick={() => setSelectedTrack(track)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  selectedTrack === track
                    ? 'bg-google-blue text-white shadow-sm'
                    : 'bg-white hover:bg-gray-100 text-gray-700 border border-gray-200'
                }`}
              >
                {track}
              </button>
            ))}
          </div>
        </div>

        {/* Confirmed Speaker Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSpeakers.map((speaker) => (
            <div
              key={speaker.id}
              onClick={() => setSelectedSpeaker(speaker)}
              className="bg-white rounded-3xl border border-gray-200 shadow-sm hover:shadow-google-card hover:border-google-blue/40 transition-all overflow-hidden flex flex-col justify-between group cursor-pointer"
            >
              <div>
                {/* Official Speaker Card Graphic */}
                <div className="relative aspect-video bg-[#F1F3F4] border-b border-gray-200 overflow-hidden">
                  <img
                    src={speaker.cardImage}
                    alt={`${speaker.name} — ${speaker.talkTitle}`}
                    className="w-full h-full object-contain group-hover:scale-[1.02] transition-transform duration-300"
                    loading="lazy"
                  />
                  <div className="absolute top-3 left-3">
                    <span
                      className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full text-white shadow-sm uppercase tracking-wider"
                      style={{ backgroundColor: speaker.accentColor }}
                    >
                      {speaker.badge}
                    </span>
                  </div>
                  <button
                    type="button"
                    aria-label={`Expand card for ${speaker.name}`}
                    className="absolute top-3 right-3 p-1.5 rounded-full bg-white/90 hover:bg-white text-gray-700 shadow-sm opacity-90 group-hover:opacity-100 transition-opacity"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Structured Speaker & Talk Details */}
                <div className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-extrabold text-lg text-gray-900 group-hover:text-google-blue transition-colors leading-snug">
                        {speaker.name}
                      </h3>
                      <p className="text-xs text-gray-600 font-medium mt-0.5">
                        {speaker.role}
                      </p>
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-google-blue-dark mt-1">
                        <Building2 className="w-3 h-3" />
                        <span>{speaker.organization}</span>
                      </span>
                    </div>
                    <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-mono font-semibold text-google-green bg-google-green/10 px-2 py-0.5 rounded-full">
                      <CheckCircle2 className="w-3 h-3" />
                      Confirmed
                    </span>
                  </div>

                  <div className="bg-[#F8F9FA] rounded-2xl p-3.5 border border-gray-200/80">
                    <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-gray-500 uppercase tracking-wider mb-1">
                      <Mic className="w-3 h-3 text-google-blue" />
                      <span>{speaker.track}</span>
                    </div>
                    <p className="text-xs sm:text-sm font-bold text-gray-900 leading-snug">
                      "{speaker.talkTitle}"
                    </p>
                  </div>
                </div>
              </div>

              <div className="px-5 py-3 bg-gray-50/70 border-t border-gray-100 flex items-center justify-between text-[11px] font-mono text-gray-500">
                <span>DevFest Toronto 2026</span>
                <span className="font-bold text-google-blue group-hover:underline">
                  View Announcement Card →
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Lightbox Modal for Full Promo Card */}
      {selectedSpeaker && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedSpeaker(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-4xl w-full overflow-hidden shadow-2xl border border-gray-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <div>
                <span
                  className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full text-white uppercase tracking-wider inline-block mb-1"
                  style={{ backgroundColor: selectedSpeaker.accentColor }}
                >
                  {selectedSpeaker.badge} • {selectedSpeaker.track}
                </span>
                <h3 className="text-lg sm:text-xl font-extrabold text-gray-900">
                  {selectedSpeaker.name} — {selectedSpeaker.role} ({selectedSpeaker.organization})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSpeaker(null)}
                className="p-2 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 transition-colors"
                aria-label="Close speaker card modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-[#F1F3F4] p-4 flex items-center justify-center">
              <img
                src={selectedSpeaker.cardImage}
                alt={`${selectedSpeaker.name} official DevFest 2026 card`}
                className="w-full max-h-[65vh] object-contain rounded-xl shadow-md"
              />
            </div>

            <div className="px-6 py-4 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-gray-600">
              <p className="font-bold text-gray-900">
                Session: "{selectedSpeaker.talkTitle}"
              </p>
              <div className="flex items-center gap-3 font-mono text-[11px] text-gray-500 shrink-0">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-google-blue" />
                  Dec 11, 2026
                </span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-google-red" />
                  Toronto Pavilion
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
