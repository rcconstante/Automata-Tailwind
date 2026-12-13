"use client";
import React, { useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckmarkBadge01Icon,
  Coffee01Icon,
  CrownIcon,
  Layers01Icon,
} from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/AppIcon";
import { BUY_ME_A_COFFEE_URL } from "@/components/StoreBadges";
import { Button } from "@/components/ui/button";
import { TimelineAnimation } from "@/components/ui/product-packs-utils/timeline-animation";

const FREE_SPECS = [
  { label: "Models", val: "DFA, NFA, PDA, TM, CFG" },
  { label: "Transducers", val: "Mealy & Moore" },
  { label: "Walkthroughs", val: "Thompson, Subset, Min" },
  { label: "Language Ops", val: "Equivalence & GNFA" },
  { label: "Exports", val: "2× PNG, SVG, LaTeX, DOT" },
  { label: "License", val: "MIT Open Source" },
];

const PRO_SPECS = [
  { label: "Everything in Free", val: "Included" },
  { label: "Mobile Companion", val: "iOS & Android" },
  { label: "Cloud Sync", val: "Web + Mobile" },
  { label: "Offline Study Packs", val: "Exam Drills" },
  { label: "Team & Classrooms", val: "Shared Sets" },
  { label: "Status", val: "Coming Soon" },
];

export const ProductPacks = () => {
  const timelineRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  return (
    <section
      id="pricing"
      ref={timelineRef}
      className="scroll-mt-20 py-20 sm:py-24 px-4 sm:px-6 bg-white text-slate-950 border-t border-slate-200/70"
    >
      <div className="max-w-4xl mx-auto">
        <TimelineAnimation
          animationNum={1}
          timelineRef={timelineRef}
          className="text-center mb-12"
        >
          <p className="text-xs font-semibold uppercase tracking-widest text-teal-700 mb-3">
            Pricing &amp; Open Source
          </p>
          <TimelineAnimation
            animationNum={2}
            timelineRef={timelineRef}
            as="h2"
            className="text-3xl sm:text-5xl font-bold leading-[1.06] tracking-[-0.045em] text-slate-950 mb-4"
          >
            All free for now
          </TimelineAnimation>
          <TimelineAnimation
            animationNum={3}
            timelineRef={timelineRef}
            as="p"
            className="text-slate-600 text-pretty max-w-xl leading-relaxed mx-auto text-base"
          >
            Every simulator, conversion walkthrough, and formal proof tool is free and open source on the web. Optional paid Pro &amp; mobile features are coming soon.
          </TimelineAnimation>
        </TimelineAnimation>

        <TimelineAnimation
          animationNum={4}
          timelineRef={timelineRef}
          className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8"
        >
          {/* Free Open Source Web Card — Unified Soft Teal Surface */}
          <TimelineAnimation
            animationNum={5}
            timelineRef={timelineRef}
            className="bg-[#F0FDFA] text-slate-950 border border-teal-200/80 rounded-3xl p-8 sm:p-10 flex flex-col justify-between shadow-sm space-y-6"
          >
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-2xl font-bold tracking-tight flex items-center gap-2.5 text-slate-950">
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-teal-700/10 text-teal-700">
                      <AppIcon icon={Layers01Icon} size={20} />
                    </span>
                    Web Studio
                  </h3>
                  <span className="px-2.5 py-1 rounded-full bg-teal-700 text-white text-[10px] font-bold uppercase tracking-wider">
                    Available Now
                  </span>
                </div>
                <p className="text-slate-600 text-sm leading-relaxed">
                  Full visual automata studio directly in your browser — no account or paywall required.
                </p>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-5xl font-bold tracking-[-0.04em] text-slate-950">$0</span>
                <span className="text-sm font-medium text-teal-800">
                  100% free &amp; open source forever on the web.
                </span>
              </div>
              <div className="space-y-3.5 pt-6 border-t border-teal-200/70">
                {FREE_SPECS.map((item) => (
                  <div key={item.label} className="flex justify-between items-center gap-3">
                    <div className="flex items-center gap-2.5 text-sm font-medium text-slate-800">
                      <AppIcon icon={CheckmarkBadge01Icon} size={18} className="text-teal-700 shrink-0" />
                      {item.label}
                    </div>
                    <span className="text-sm text-slate-700 font-semibold font-mono text-right">
                      {item.val}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <Button
              onClick={() => navigate("/simulator")}
              className="w-full h-12 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-sm font-semibold transition-colors"
            >
              Open Studio
            </Button>
          </TimelineAnimation>

          {/* Pro / Paid Tier (Coming Soon) — Unified Deep Slate Surface */}
          <TimelineAnimation
            animationNum={6}
            timelineRef={timelineRef}
            className="bg-[#0F172A] text-white border border-slate-800 rounded-3xl p-8 sm:p-10 flex flex-col justify-between shadow-xl space-y-6"
          >
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-2xl font-bold tracking-tight flex items-center gap-2.5 text-white">
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-teal-500/15 text-teal-400">
                      <AppIcon icon={CrownIcon} size={20} />
                    </span>
                    Statecraft Pro
                  </h3>
                  <span className="px-2.5 py-1 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30 text-[10px] font-bold uppercase tracking-wider">
                    Coming Soon
                  </span>
                </div>
                <TimelineAnimation
                  animationNum={7}
                  timelineRef={timelineRef}
                  className="text-slate-400 text-sm leading-relaxed"
                >
                  Optional cloud sync &amp; native mobile companion are in the works. Support development today with a coffee.
                </TimelineAnimation>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-5xl font-bold tracking-[-0.04em] text-white">Soon</span>
                <TimelineAnimation
                  animationNum={8}
                  timelineRef={timelineRef}
                  className="text-sm font-medium text-teal-400"
                >
                  Paid tier launching later — web stays free.
                </TimelineAnimation>
              </div>

              <div className="space-y-3.5 pt-6 border-t border-slate-800">
                {PRO_SPECS.map((item) => (
                  <div key={item.label} className="flex justify-between items-center gap-3">
                    <div className="flex items-center gap-2.5 text-sm font-medium text-slate-200">
                      <AppIcon icon={CheckmarkBadge01Icon} size={18} className="text-teal-400 shrink-0" />
                      {item.label}
                    </div>
                    <span className="text-sm font-semibold font-mono text-slate-400 text-right">
                      {item.val}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <a
              href={BUY_ME_A_COFFEE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-12 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <AppIcon icon={Coffee01Icon} size={17} />
              Buy Me a Coffee
            </a>
          </TimelineAnimation>
        </TimelineAnimation>
      </div>
    </section>
  );
};

export default ProductPacks;
