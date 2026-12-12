"use client";
import React, { useRef } from "react";
import { useNavigate } from "react-router-dom";
import { AppleIcon, CheckmarkBadge01Icon, CrownIcon, Layers01Icon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/AppIcon";
import { Button } from "@/components/ui/button";
import { TimelineAnimation } from "@/components/ui/product-packs-utils/timeline-animation";
import { useAccount } from "@/contexts/AccountContext";

const FREE_SPECS = [
  { label: "Models", val: "DFA, NFA, ε-NFA, PDA" },
  { label: "Regex Engine", val: "Included" },
  { label: "Conversions", val: "NFA → DFA, Min" },
  { label: "Exports", val: "PNG, SVG, JSON" },
  { label: "Storage", val: "Local Browser" },
  { label: "Account", val: "Web Sign-up" },
];

const PRO_SPECS = [
  { label: "Everything in Free", val: "Included" },
  { label: "Cloud Sync", val: "Web + Mobile" },
  { label: "Workspaces", val: "Unlimited" },
  { label: "Exports", val: "4× PNG, SVG, LaTeX" },
  { label: "Offline App", val: "iOS & Android" },
  { label: "Upgrade Flow", val: "App Store / Play" },
];

export const ProductPacks = () => {
  const timelineRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { openAuthModal } = useAccount();

  return (
    <section
      id="pricing"
      ref={timelineRef}
      className="py-20 sm:py-24 px-4 sm:px-6 bg-white text-slate-950 border-t border-slate-200/70"
    >
      <div className="max-w-4xl mx-auto">
        <TimelineAnimation
          animationNum={1}
          timelineRef={timelineRef}
          className="text-center mb-12"
        >
          <p className="text-xs font-semibold uppercase tracking-widest text-teal-700 mb-3">
            Pricing
          </p>
          <TimelineAnimation
            animationNum={2}
            timelineRef={timelineRef}
            as="h2"
            className="text-3xl sm:text-5xl font-bold leading-[1.06] tracking-[-0.045em] text-slate-950 mb-4"
          >
            Simple pricing
          </TimelineAnimation>
          <TimelineAnimation
            animationNum={3}
            timelineRef={timelineRef}
            as="p"
            className="text-slate-600 text-pretty max-w-lg leading-relaxed mx-auto text-base"
          >
            Use Statecraft free on the web. Upgrade once for $10 via the App Store or Google Play.
          </TimelineAnimation>
        </TimelineAnimation>

        <TimelineAnimation
          animationNum={4}
          timelineRef={timelineRef}
          className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8"
        >
          {/* Free Web Card — Unified Soft Teal Surface */}
          <TimelineAnimation
            animationNum={5}
            timelineRef={timelineRef}
            className="bg-[#F0FDFA] text-slate-950 border border-teal-200/80 rounded-3xl p-8 sm:p-10 flex flex-col justify-between shadow-sm space-y-6"
          >
            <div className="space-y-6">
              <div className="space-y-2">
                <h3 className="text-2xl font-bold tracking-tight flex items-center gap-2.5 text-slate-950">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-teal-700/10 text-teal-700">
                    <AppIcon icon={Layers01Icon} size={20} />
                  </span>
                  Web Free
                </h3>
                <p className="text-slate-600 text-sm leading-relaxed">
                  Create an account and use Statecraft directly in your browser.
                </p>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-5xl font-bold tracking-[-0.04em] text-slate-950">Free</span>
                <span className="text-sm font-medium text-teal-800">
                  No hidden fees.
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

          {/* Pro Card ($10 App Store IAP) — Unified Deep Slate Surface */}
          <TimelineAnimation
            animationNum={6}
            timelineRef={timelineRef}
            className="bg-[#0F172A] text-white border border-slate-800 rounded-3xl p-8 sm:p-10 flex flex-col justify-between shadow-xl space-y-6"
          >
            <div className="space-y-6">
              <div className="space-y-2">
                <h3 className="text-2xl font-bold tracking-tight flex items-center gap-2.5 text-white">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-teal-500/15 text-teal-400">
                    <AppIcon icon={CrownIcon} size={20} />
                  </span>
                  Statecraft Pro
                </h3>
                <TimelineAnimation
                  animationNum={7}
                  timelineRef={timelineRef}
                  className="text-slate-400 text-sm leading-relaxed"
                >
                  Upgrade your web account via the App Store or Google Play app.
                </TimelineAnimation>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-5xl font-bold tracking-[-0.04em] text-white">$10</span>
                <TimelineAnimation
                  animationNum={8}
                  timelineRef={timelineRef}
                  className="text-sm font-medium text-teal-400"
                >
                  One-time In-App Purchase.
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

            <Button
              onClick={() => openAuthModal("upgrade")}
              className="w-full h-12 rounded-full bg-teal-500 hover:bg-teal-400 text-slate-950 text-sm font-semibold gap-2 transition-colors"
            >
              <AppIcon icon={AppleIcon} size={17} />
              Upgrade on App Store
            </Button>
          </TimelineAnimation>
        </TimelineAnimation>
      </div>
    </section>
  );
};

export default ProductPacks;
