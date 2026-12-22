"use client";

import { useState } from "react";
import { ArrowUpRight, Check, Copy, Github, RefreshCw, X } from "lucide-react";
import {
  PROFILE_INFO,
  VERIFIED_PROJECTS,
  VERIFIED_SKILLS,
} from "@/data/portfolioData";
import { GitHubState } from "@/hooks/useGitHubData";

export default function ArchiveDrawer({
  gh,
  webglSupported,
  onClose,
  onJumpTo3D,
}: {
  gh: GitHubState;
  webglSupported: boolean;
  onClose?: () => void;
  onJumpTo3D?: (idx: number) => void;
}) {
  const [copied, setCopied] = useState(false);
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE_INFO.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard restriction
    }
  };

  const coreSkills = VERIFIED_SKILLS.filter((s) => s.tier === "Core Skill");
  const appliedSkills = VERIFIED_SKILLS.filter((s) => s.tier === "Used in Implementation");

  return (
    <div
      className={
        webglSupported
          ? "fixed inset-0 z-50 bg-[#11100e]/65 backdrop-blur-sm flex justify-end"
          : "min-h-screen w-full bg-[#f5f2ec] text-[#11100e] overflow-y-auto"
      }
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="Engineering Archive Index"
        onClick={(e) => e.stopPropagation()}
        className={
          webglSupported
            ? "w-full max-w-[820px] h-full bg-[#f5f2ec] text-[#11100e] border-l border-[#11100e] p-6 sm:p-10 overflow-y-auto"
            : "max-w-5xl mx-auto px-5 sm:px-10 py-10"
        }
      >
        <div className="flex items-center justify-between pb-4 border-b border-[#11100e]">
          <div className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-[#1b38d8]">
            DEEPAK PARAGI // DIRECT ARCHIVE INDEX
          </div>
          {onClose && webglSupported && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close archive index"
              className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#11100e] hover:text-[#1b38d8] cursor-pointer"
            >
              <span>Close [ESC]</span>
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Identity + Quick Recruiter Links */}
        <div className="py-7 border-b border-[#11100e]/15 space-y-4">
          <h2 className="font-serif-editorial text-4xl sm:text-5xl font-normal text-[#11100e] leading-[0.98]">
            AI Systems &amp; Applied ML Portfolio
          </h2>
          <p className="text-sm text-[#433f38] leading-relaxed max-w-2xl font-sans">
            {PROFILE_INFO.role}. Architecting RAG retrieval engines, interpretable NLP classifiers, and full-stack software across{" "}
            <strong>DeepCipher Studio</strong>.
          </p>
          <div className="flex flex-wrap gap-x-6 gap-y-2 pt-1 font-mono text-[11px] uppercase tracking-[0.15em]">
            <a
              href={`${basePath}/Deepak_Paragi_Resume_G.pdf`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#1b38d8] border-b border-[#1b38d8] pb-0.5 hover:text-[#11100e] hover:border-[#11100e]"
            >
              Resume PDF <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
            <a
              href={PROFILE_INFO.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#11100e] border-b border-[#11100e] pb-0.5 hover:text-[#1b38d8] hover:border-[#1b38d8]"
            >
              GitHub (@{PROFILE_INFO.username}) <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
            <a
              href={PROFILE_INFO.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#11100e] border-b border-[#11100e] pb-0.5 hover:text-[#1b38d8] hover:border-[#1b38d8]"
            >
              LinkedIn <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={copyEmail}
              className="inline-flex items-center gap-1.5 text-[#5d5b54] hover:text-[#1b38d8] cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#1b38d8]" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? "Copied Email" : PROFILE_INFO.email}
            </button>
          </div>
        </div>

        {/* Verified GitHub Ledger */}
        <div className="py-5 border-b border-[#11100e]/15 flex flex-wrap items-center justify-between gap-4 font-mono text-[11px]">
          <div className="flex flex-wrap gap-6 text-[#11100e]">
            <span>REPOS: <strong>{gh.user.public_repos}</strong></span>
            <span>STARS: <strong>{gh.totalStars}</strong></span>
            <span>FOLLOWERS: <strong>{gh.user.followers}</strong></span>
            <span className="text-[#1b38d8]">{gh.isLive ? "GITHUB REST LIVE" : "VERIFIED SNAPSHOT"}</span>
          </div>
          <button
            type="button"
            onClick={gh.refresh}
            disabled={gh.loading}
            className="inline-flex items-center gap-1.5 text-[#5d5b54] hover:text-[#1b38d8] cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3 h-3 ${gh.loading ? "animate-spin" : ""}`} />
            {gh.loading ? "SYNCING" : "SYNC GH"}
          </button>
        </div>

        {/* Direct Project Index */}
        <div className="divide-y divide-[#11100e]/15">
          {VERIFIED_PROJECTS.map((project, idx) => (
            <article key={project.id} className="py-6 space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-xs text-[#5d5b54]">{project.index}</span>
                  <h3 className="font-serif-editorial text-2xl sm:text-3xl text-[#11100e]">
                    {project.title}
                  </h3>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#1b38d8]">
                  {project.status}
                </span>
              </div>

              <p className="text-xs text-[#433f38] leading-relaxed font-sans">{project.architecture}</p>
              <p className="text-[11px] font-mono text-[#5d5b54]">{project.stack.join(" · ")}</p>

              <div className="pt-1 flex flex-wrap gap-5 font-mono text-[11px] uppercase tracking-[0.14em]">
                {onJumpTo3D && webglSupported && (
                  <button
                    type="button"
                    onClick={() => onJumpTo3D(idx)}
                    className="text-[#c87b42] border-b border-[#c87b42] pb-0.5 hover:text-[#11100e] hover:border-[#11100e] cursor-pointer"
                  >
                    Inspect in 3D Specimen →
                  </button>
                )}
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#11100e] border-b border-[#11100e]/40 pb-0.5 hover:text-[#1b38d8] hover:border-[#1b38d8]"
                >
                  <Github className="w-3 h-3" /> Source
                </a>
                {project.liveUrl && (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#1b38d8] border-b border-[#1b38d8] pb-0.5"
                  >
                    Live Demo <ArrowUpRight className="w-3 h-3" />
                  </a>
                )}
              </div>
            </article>
          ))}

          {/* Honest disclosure of README-only Energy repository */}
          <article className="py-5 space-y-1.5 opacity-80">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-xs text-[#5d5b54]">07</span>
                <h3 className="font-serif-editorial text-2xl text-[#11100e]">
                  AI-Based Energy Consumption Prediction
                </h3>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#5d5b54]">
                Architecture Concept Only · Source Pending
              </span>
            </div>
            <p className="text-xs text-[#5d5b54] font-sans">
              Disclosed transparently: currently hosts only a README specification on GitHub (`Ai-Based-Energy-consumption-prediction`) without pushed training or API code.
            </p>
            <a
              href="https://github.com/deepakparagi/Ai-Based-Energy-consumption-prediction"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[#5d5b54] border-b border-[#5d5b54]/40 pb-0.5 hover:text-[#11100e]"
            >
              View Spec README <ArrowUpRight className="w-3 h-3" />
            </a>
          </article>
        </div>

        {/* Core vs Applied Technologies */}
        <div className="mt-6 pt-6 border-t border-[#11100e] grid sm:grid-cols-2 gap-6 font-mono text-xs">
          <div>
            <div className="text-[10px] uppercase tracking-[0.18em] text-[#1b38d8] mb-2">
              Core Engineering Skills
            </div>
            <div className="text-[#11100e] leading-relaxed">
              {coreSkills.map((s) => s.name).join(" · ")}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-[0.18em] text-[#5d5b54] mb-2">
              Applied in Project Builds
            </div>
            <div className="text-[#433f38] leading-relaxed">
              {appliedSkills.map((s) => s.name).join(" · ")}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
