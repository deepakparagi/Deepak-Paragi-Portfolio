"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Check, Copy, RefreshCw } from "lucide-react";
import { PROFILE_INFO, VERIFIED_PROJECTS } from "@/data/portfolioData";
import { useExperiencePrefs } from "@/hooks/useExperiencePrefs";
import { useGitHubData } from "@/hooks/useGitHubData";
import WebGLBoundary from "@/components/WebGLBoundary";
import ArchiveDrawer from "@/components/ArchiveDrawer";
import type { ChamberTelemetry } from "@/components/three/CipherInstrumentScene";

const CipherInstrumentScene = dynamic(
  () => import("@/components/three/CipherInstrumentScene"),
  { ssr: false }
);

const CHAMBER_ZS = [-8, -22, -36, -50, -64, -78];

export default function CipherExperience() {
  const gh = useGitHubData();
  const prefs = useExperiencePrefs();

  const [hasEntered, setHasEntered] = useState(false);
  const [targetZ, setTargetZ] = useState(12);
  const [explodedIndex, setExplodedIndex] = useState(-1);
  const [indexOpen, setIndexOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [emailCopied, setEmailCopied] = useState(false);
  const [telemetry, setTelemetry] = useState<ChamberTelemetry>({
    z: 12,
    degree: 0,
    lightBlend: 0,
    nearestIndex: -1,
    fps: 60,
  });

  const audioCtxRef = useRef<AudioContext | null>(null);

  const playTone = useCallback(
    (freq = 260, dur = 0.25) => {
      if (!soundEnabled || typeof window === "undefined") return;
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
        const ctx = audioCtxRef.current;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(0.028, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + dur);
      } catch {
        // Ignore audio policy errors
      }
    },
    [soundEnabled]
  );

  const enterChamber = useCallback(() => {
    if (hasEntered) return;
    setHasEntered(true);
    setTargetZ(prefs.isMobile ? -1.4 : -3.4);
    playTone(260, 0.35);
  }, [hasEntered, prefs.isMobile, playTone]);

  const openSpecimen = useCallback(
    (idx: number) => {
      setHasEntered(true);
      setExplodedIndex(idx);
      const offset = prefs.isMobile ? 9.4 : 5.7;
      setTargetZ(CHAMBER_ZS[idx] + offset);
      playTone(420, 0.3);
    },
    [prefs.isMobile, playTone]
  );

  const collapseExploded = useCallback(() => {
    setExplodedIndex(-1);
    playTone(290, 0.22);
  }, [playTone]);

  const jumpToStop = useCallback(
    (z: number) => {
      if (z < 10 && !hasEntered) setHasEntered(true);
      setExplodedIndex(-1);
      if (z > 10) {
        setTargetZ(12);
      } else if (z <= -90) {
        setTargetZ(-94);
      } else {
        setTargetZ(z + (prefs.isMobile ? 8.6 : 4.6));
      }
      playTone(340, 0.2);
    },
    [hasEntered, prefs.isMobile, playTone]
  );

  const handleScrollDelta = useCallback((deltaZ: number) => {
    setTargetZ((prev) => Math.max(-94, Math.min(12, prev + deltaZ)));
  }, []);

  const compassStops = useMemo(
    () => [
      { label: "000° ENTRY", z: 12 },
      { label: "055° STUDY", z: CHAMBER_ZS[0] },
      { label: "110° OUTREACH", z: CHAMBER_ZS[1] },
      { label: "165° CINEPULSE", z: CHAMBER_ZS[2] },
      { label: "220° FITNESS", z: CHAMBER_ZS[3] },
      { label: "275° KHANS", z: CHAMBER_ZS[4] },
      { label: "325° STUDIO", z: CHAMBER_ZS[5] },
      { label: "360° DIALOGUE", z: -94 },
    ],
    []
  );

  // Keyboard Navigation (Arrow keys + Escape)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (indexOpen) setIndexOpen(false);
        else if (explodedIndex !== -1) collapseExploded();
        return;
      }
      if (indexOpen) return;

      if (e.key === "ArrowDown" || e.key === "ArrowRight" || e.key === "PageDown") {
        e.preventDefault();
        if (!hasEntered) {
          enterChamber();
          return;
        }
        const curIdx = compassStops.findIndex(
          (s) => Math.abs(targetZ - (s.z > 10 ? 12 : s.z <= -90 ? -94 : s.z + 4.6)) < 6
        );
        const nextIdx = Math.min(compassStops.length - 1, Math.max(0, curIdx) + 1);
        jumpToStop(compassStops[nextIdx].z);
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        const curIdx = compassStops.findIndex(
          (s) => Math.abs(targetZ - (s.z > 10 ? 12 : s.z <= -90 ? -94 : s.z + 4.6)) < 6
        );
        const prevIdx = Math.max(0, (curIdx === -1 ? 1 : curIdx) - 1);
        jumpToStop(compassStops[prevIdx].z);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [compassStops, enterChamber, explodedIndex, collapseExploded, hasEntered, indexOpen, jumpToStop, targetZ]);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE_INFO.email);
      setEmailCopied(true);
      setTimeout(() => setEmailCopied(false), 2000);
    } catch {
      // Ignore
    }
  };

  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
  const sunlit = telemetry.lightBlend > 0.55;
  const showExit = telemetry.lightBlend > 0.72 && explodedIndex === -1;
  const activeSpecimen =
    explodedIndex !== -1
      ? VERIFIED_PROJECTS[explodedIndex]
      : telemetry.nearestIndex !== -1
      ? VERIFIED_PROJECTS[telemetry.nearestIndex]
      : null;

  // WebGL Unavailable Graceful Fallback
  if (prefs.mounted && !prefs.webglSupported) {
    return <ArchiveDrawer gh={gh} webglSupported={false} />;
  }

  return (
    <div
      className={`relative w-screen h-screen overflow-hidden select-none transition-colors duration-700 ${
        sunlit ? "text-[#11100e]" : "text-[#f2ede4]"
      }`}
    >
      {/* Interactive Three.js WebGL Stage */}
      {prefs.mounted && (
        <WebGLBoundary fallback={<ArchiveDrawer gh={gh} webglSupported={false} />}>
          <CipherInstrumentScene
            projects={VERIFIED_PROJECTS}
            chamberZs={CHAMBER_ZS}
            hasEntered={hasEntered}
            targetZ={targetZ}
            explodedIndex={explodedIndex}
            isMobile={prefs.isMobile}
            reducedMotion={prefs.reducedMotion}
            onEnter={enterChamber}
            onSelectSpecimen={openSpecimen}
            onCollapseExploded={collapseExploded}
            onScrollDelta={handleScrollDelta}
            onTelemetry={setTelemetry}
          />
        </WebGLBoundary>
      )}

      {/* Peripheral Corner Masthead */}
      <header className="fixed top-4 sm:top-6 inset-x-4 sm:inset-x-8 z-30 flex items-center justify-between gap-3 font-mono text-[9.5px] sm:text-[10.5px] uppercase tracking-[0.16em] sm:tracking-[0.2em] pointer-events-none">
        <div className="truncate max-w-[44vw] pointer-events-auto">
          {PROFILE_INFO.name} // AI ENGINEER
        </div>
        <div className="flex items-center gap-3.5 sm:gap-6 shrink-0 pointer-events-auto whitespace-nowrap">
          <button
            type="button"
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (next) playTone(320, 0.25);
            }}
            className="opacity-75 hover:opacity-100 transition-opacity cursor-pointer whitespace-nowrap"
          >
            AUDIO · {soundEnabled ? "ON" : "OFF"}
          </button>
          <button
            type="button"
            onClick={() => setIndexOpen(true)}
            className={`border-b pb-0.5 cursor-pointer transition-opacity opacity-90 hover:opacity-100 whitespace-nowrap ${
              sunlit ? "border-[#1b38d8] text-[#1b38d8]" : "border-[#c87b42] text-[#c87b42]"
            }`}
          >
            INDEX [01–06]
          </button>
          <a
            href={`${basePath}/Deepak_Paragi_Resume_G.pdf`}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline opacity-75 hover:opacity-100 transition-opacity"
          >
            RESUME PDF
          </a>
        </div>
      </header>

      {/* ACT I — APERTURE CALIBRATION GATE */}
      <section
        aria-label="Opening Aperture"
        className={`fixed inset-0 z-[25] flex flex-col items-center justify-center px-6 text-center transition-all duration-700 ${
          hasEntered ? "opacity-0 invisible pointer-events-none" : "opacity-100 visible pointer-events-auto"
        }`}
        style={{
          background:
            "radial-gradient(circle at 50% 45%, rgba(17, 16, 14, 0.28) 0%, rgba(17, 16, 14, 0.90) 78%)",
        }}
      >
        <div className="font-mono text-[10.5px] uppercase tracking-[0.26em] text-[#c87b42] mb-4">
          DEEPAK PARAGI · AI ENGINEER · DEEPCIPHER
        </div>
        <h1 className="font-serif-editorial text-[2.7rem] sm:text-[4.6rem] lg:text-[6rem] font-normal leading-[0.94] tracking-[-0.02em] text-[#f2ede4] max-w-[14ch]">
          Where Raw Signal Becomes <em className="italic text-[#c87b42]">Form.</em>
        </h1>
        <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.16em] text-[#c7bfb3] max-w-xl leading-relaxed">
          Architecting intelligent systems, retrieval pipelines &amp; practical AI applications
        </p>

        <div className="mt-8 flex flex-col items-center gap-5">
          <button
            id="enter-chamber-btn"
            type="button"
            onClick={enterChamber}
            className="group relative w-[124px] h-[124px] rounded-full border border-[#f2ede4]/30 hover:border-[#c87b42] bg-[#11100e]/60 text-[#f2ede4] grid place-items-center font-mono text-[10px] uppercase tracking-[0.2em] transition-transform duration-300 hover:scale-105 cursor-pointer"
          >
            <span>
              ENTER
              <br />
              CHAMBER
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIndexOpen(true)}
            className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#989084] hover:text-[#f2ede4] border-b border-transparent hover:border-[#f2ede4] pb-0.5 cursor-pointer"
          >
            Or open direct recruiter index →
          </button>
        </div>
      </section>

      {/* ACT II — Z-AXIS CHAMBER CAPTION */}
      {hasEntered && explodedIndex === -1 && !showExit && activeSpecimen && (
        <section
          aria-label="Active Chamber Project"
          className="fixed inset-x-4 sm:inset-x-9 bottom-[72px] sm:bottom-[86px] z-[15] pointer-events-none max-w-xl"
        >
          <div className="font-mono text-[10.5px] uppercase tracking-[0.22em] text-[#c87b42] mb-1.5">
            CHAMBER {activeSpecimen.index} // {activeSpecimen.category} · {activeSpecimen.status}
          </div>
          <h2 className="font-serif-editorial text-[2.3rem] sm:text-[4.2rem] lg:text-[5rem] font-normal leading-[0.94] text-[#f2ede4]">
            {activeSpecimen.title}
          </h2>
          <p className="mt-2.5 text-xs text-[#c7bfb3] leading-relaxed font-sans max-w-md">
            {activeSpecimen.problem}
          </p>
          <div className="mt-3.5 flex flex-wrap items-center gap-5 pointer-events-auto">
            <button
              id="explode-specimen-btn"
              type="button"
              onClick={() => openSpecimen(telemetry.nearestIndex)}
              className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-[#f2ede4] border-b border-[#c87b42] pb-0.5 hover:text-[#c87b42] cursor-pointer"
            >
              Explode 3-Layer Specimen →
            </button>
            <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-[0.16em] text-[#989084]">
              Scroll, swipe, or arrow keys to navigate
            </span>
          </div>
        </section>
      )}

      {/* ACT III — EXPLODED 3-LAYER SPECIMEN ENGINEERING LEDGER */}
      {explodedIndex !== -1 && (
        <section
          aria-label="Exploded Specimen Details"
          className="fixed inset-x-4 sm:inset-x-9 bottom-[66px] sm:bottom-[76px] z-[22] pointer-events-auto"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-end bg-[#11100e]/82 backdrop-blur-sm p-4 sm:p-5 border-t border-[#c87b42]/50">
            <div className="lg:col-span-4 space-y-1.5">
              <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#c87b42]">
                PLANE 01 // PRODUCT &amp; PROBLEM [{VERIFIED_PROJECTS[explodedIndex].index}]
              </div>
              <h2 className="font-serif-editorial text-3xl sm:text-4xl text-[#f2ede4] leading-none">
                {VERIFIED_PROJECTS[explodedIndex].title}
              </h2>
              <p className="text-xs text-[#dfd8cc] leading-relaxed font-sans pt-1">
                {VERIFIED_PROJECTS[explodedIndex].tagline}
              </p>
            </div>

            <div className="lg:col-span-4 border-l border-[#c87b42]/60 pl-4 space-y-1.5">
              <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#c87b42]">
                PLANE 02 // ENGINEERING ARCHITECTURE
              </div>
              <p className="text-[11.5px] text-[#f2ede4] leading-relaxed font-sans">
                {VERIFIED_PROJECTS[explodedIndex].architecture}
              </p>
              <p className="text-[11px] text-[#b8b0a4] leading-relaxed font-mono">
                {VERIFIED_PROJECTS[explodedIndex].implementation}
              </p>
            </div>

            <div className="lg:col-span-4 space-y-2.5 lg:text-right">
              <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#c87b42]">
                PLANE 03 // IMPLEMENTATION &amp; LINKS
              </div>
              <div className="font-mono text-[10.5px] text-[#c7bfb3] tracking-[0.08em]">
                {VERIFIED_PROJECTS[explodedIndex].stack.join(" · ")}
              </div>
              <div className="flex flex-wrap lg:justify-end gap-4 pt-1 font-mono text-[10.5px] uppercase tracking-[0.16em]">
                <button
                  type="button"
                  onClick={collapseExploded}
                  className="text-[#c87b42] border-b border-[#c87b42] pb-0.5 cursor-pointer"
                >
                  Collapse
                </button>
                <a
                  href={VERIFIED_PROJECTS[explodedIndex].githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#f2ede4] border-b border-[#f2ede4] pb-0.5 inline-flex items-center gap-1"
                >
                  GitHub <ArrowUpRight className="w-3 h-3" />
                </a>
                {VERIFIED_PROJECTS[explodedIndex].liveUrl && (
                  <a
                    href={VERIFIED_PROJECTS[explodedIndex].liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#f2ede4] border-b border-[#f2ede4] pb-0.5 inline-flex items-center gap-1"
                  >
                    Live <ArrowUpRight className="w-3 h-3" />
                  </a>
                )}
                {explodedIndex < VERIFIED_PROJECTS.length - 1 && (
                  <button
                    type="button"
                    onClick={() => openSpecimen(explodedIndex + 1)}
                    className="text-[#989084] hover:text-[#f2ede4] cursor-pointer"
                  >
                    Next →
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ACT IV — DAYLIGHT LIMESTONE EXIT + LIVE GITHUB TELEMETRY */}
      {showExit && (
        <section
          aria-label="Contact and GitHub Telemetry"
          className="fixed inset-0 z-[18] flex flex-col justify-center px-5 sm:px-10 max-w-6xl mx-auto pointer-events-auto"
        >
          <div className="font-mono text-[10.5px] uppercase tracking-[0.22em] text-[#1b38d8] mb-3">
            360° // EXIT CHAMBER — {PROFILE_INFO.name}
          </div>
          <h2 className="font-serif-editorial text-[2.6rem] sm:text-[4.8rem] lg:text-[5.8rem] font-normal leading-[0.94] text-[#11100e] max-w-[14ch]">
            Have an interesting <em className="italic text-[#1b38d8]">system</em> to construct?
          </h2>
          <p className="mt-4 text-xs sm:text-sm text-[#433f38] max-w-xl leading-relaxed font-sans">
            AI Engineer &amp; Founder at <strong>DeepCipher Studio</strong>. Building RAG pipelines, Scikit-Learn NLP systems, and production Next.js + FastAPI applications.
          </p>

          {/* Subtle Architectural GitHub Live Telemetry Ledger */}
          <div className="mt-6 pt-4 border-t border-[#11100e]/18 flex flex-wrap items-center gap-x-8 gap-y-2 font-mono text-[11px] text-[#11100e]">
            <span>REPOS: <strong>{gh.user.public_repos}</strong></span>
            <span>STARS: <strong>{gh.totalStars}</strong></span>
            <span>FOLLOWERS: <strong>{gh.user.followers}</strong></span>
            <span>1Y CONTRIBUTIONS: <strong>130</strong></span>
            <span className="text-[#1b38d8]">
              {gh.isLive ? "GITHUB REST LIVE" : "VERIFIED FALLBACK"}
            </span>
            <button
              type="button"
              onClick={gh.refresh}
              disabled={gh.loading}
              className="inline-flex items-center gap-1 text-[#5d5b54] hover:text-[#1b38d8] cursor-pointer"
            >
              <RefreshCw className={`w-3 h-3 ${gh.loading ? "animate-spin" : ""}`} />
              Sync
            </button>
          </div>
          {gh.repos.length > 0 && (
            <div className="mt-2 font-mono text-[10.5px] text-[#5d5b54]">
              LATEST REPOSITORIES:{" "}
              {gh.repos.slice(0, 3).map((r, i) => (
                <a
                  key={r.name}
                  href={r.html_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#11100e] hover:text-[#1b38d8] underline decoration-[#11100e]/25 mr-3"
                >
                  {i > 0 ? "" : ""}
                  {r.name} ({r.pushed_at.slice(0, 10)})
                </a>
              ))}
            </div>
          )}

          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 font-mono text-[11px] uppercase tracking-[0.16em]">
            <a
              href={`mailto:${PROFILE_INFO.email}`}
              className="text-[#11100e] border-b border-[#11100e] pb-0.5 hover:text-[#1b38d8] hover:border-[#1b38d8]"
            >
              {PROFILE_INFO.email}
            </a>
            <button
              type="button"
              onClick={copyEmail}
              className="inline-flex items-center gap-1 text-[#5d5b54] hover:text-[#1b38d8] cursor-pointer"
            >
              {emailCopied ? <Check className="w-3.5 h-3.5 text-[#1b38d8]" /> : <Copy className="w-3.5 h-3.5" />}
              {emailCopied ? "Copied" : "Copy"}
            </button>
            <a
              href={PROFILE_INFO.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#11100e] border-b border-[#11100e] pb-0.5 hover:text-[#1b38d8] hover:border-[#1b38d8]"
            >
              GitHub
            </a>
            <a
              href={PROFILE_INFO.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#11100e] border-b border-[#11100e] pb-0.5 hover:text-[#1b38d8] hover:border-[#1b38d8]"
            >
              LinkedIn
            </a>
            <a
              href="https://deepcipher-studio.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#11100e] border-b border-[#11100e] pb-0.5 hover:text-[#1b38d8] hover:border-[#1b38d8]"
            >
              DeepCipher Studio
            </a>
            <a
              href={`${basePath}/Deepak_Paragi_Resume_G.pdf`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#1b38d8] border-b border-[#1b38d8] pb-0.5"
            >
              Resume PDF
            </a>
          </div>
        </section>
      )}

      {/* PERIPHERAL ROTARY DEGREE COMPASS */}
      <nav
        aria-label="Chamber Compass Navigation"
        className="fixed bottom-4 sm:bottom-6 inset-x-4 sm:inset-x-8 z-30 flex items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-[0.16em]"
      >
        <div className="flex items-center gap-4 sm:gap-5 overflow-x-auto no-scrollbar max-w-full">
          {compassStops.map((stop, idx) => {
            const isStopActive =
              (idx === 0 && !hasEntered) ||
              (idx === compassStops.length - 1 && showExit) ||
              (idx > 0 && idx < compassStops.length - 1 && telemetry.nearestIndex === idx - 1 && !showExit);

            return (
              <button
                key={stop.label}
                type="button"
                onClick={() => jumpToStop(stop.z)}
                className={`shrink-0 py-1 border-b transition-opacity cursor-pointer ${
                  isStopActive
                    ? sunlit
                      ? "opacity-100 border-[#1b38d8]"
                      : "opacity-100 border-[#c87b42]"
                    : "opacity-50 hover:opacity-90 border-transparent"
                }`}
              >
                {stop.label}
              </button>
            );
          })}
        </div>

        <div className="hidden md:flex items-center gap-3 shrink-0 tabular-nums">
          <span>{String(telemetry.degree).padStart(3, "0")}°</span>
          <span className="w-20 h-px bg-current/25 relative block">
            <i
              className={`absolute left-0 -top-[1px] h-[3px] block transition-all ${
                sunlit ? "bg-[#1b38d8]" : "bg-[#c87b42]"
              }`}
              style={{ width: `${(telemetry.degree / 360) * 100}%` }}
            />
          </span>
        </div>
      </nav>

      {/* DIRECT ARCHIVE INDEX DRAWER */}
      {indexOpen && (
        <ArchiveDrawer
          gh={gh}
          webglSupported={prefs.webglSupported}
          onClose={() => setIndexOpen(false)}
          onJumpTo3D={(idx) => {
            setIndexOpen(false);
            openSpecimen(idx);
          }}
        />
      )}
    </div>
  );
}
