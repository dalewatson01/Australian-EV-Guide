import React, { useState, useEffect } from "react";
import { Sparkles, Brain, Award, Users, RefreshCw, AlertCircle, ThumbsUp, Check, Scale } from "lucide-react";
import { motion } from "motion/react";
import { EV } from "../types";

interface ComparisonPillar {
  pillar: string;
  analysis: string;
  winner: string;
}

interface ProfileMatch {
  profile: string;
  recommendedModel: string;
  reason: string;
}

interface AIReviewResult {
  summary: string;
  comparisonPoints: ComparisonPillar[];
  recommendation: {
    overallWinner: string;
    rationale: string;
    profileMatch: ProfileMatch[];
  };
  closingVerdict: string;
}

interface AICompareReviewerProps {
  compareList: EV[];
  selectedState: string;
}

export const AICompareReviewer: React.FC<AICompareReviewerProps> = ({
  compareList,
  selectedState,
}) => {
  const [loading, setLoading] = useState<boolean>(false);
  const [loadingStep, setLoadingStep] = useState<number>(0);
  const [review, setReview] = useState<AIReviewResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const steps = [
    "Initializing neural comparison models...",
    "Aligning battery chemistries & WLTP range capacities...",
    "Calculating state stamp duties and novated lease FBT margins...",
    "Formulating optimal buyer profile personas...",
    "Writing comprehensive editorial review and recommendation...",
  ];

  // Auto-advance loading steps during generation
  useEffect(() => {
    let interval: any;
    if (loading) {
      interval = setInterval(() => {
        setLoadingStep((prev) => {
          if (prev < steps.length - 1) return prev + 1;
          return prev;
        });
      }, 2500);
    } else {
      setLoadingStep(0);
    }
    return () => clearInterval(interval);
  }, [loading]);

  const handleComposeReview = async () => {
    if (compareList.length === 0) return;
    setLoading(true);
    setError(null);
    setReview(null);

    try {
      const response = await fetch("/api/compare-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vehicles: compareList,
          selectedState,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to compile comparison review. Please try again.");
      }

      const data = await response.json();
      setReview(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred while composing the review.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="ai-compare-reviewer-container" className="mt-8 space-y-6">
      {/* Action Header Card */}
      <div className="bg-gradient-to-br from-[#091B12] to-[#123321] rounded-2xl p-6 border border-[#234A35] shadow-md text-left">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="bg-emerald-500 text-[#091B12] font-mono text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full flex items-center gap-1">
                <Sparkles size={10} className="animate-pulse" /> AI ADVANCED LABS
              </span>
              <span className="text-[10px] text-emerald-300 font-mono tracking-tight font-semibold">
                State Model Analyzer active ({selectedState})
              </span>
            </div>
            <h3 className="text-lg font-serif-editorial font-bold text-white tracking-tight italic mt-1">
              Automated Comparative Editorial & Recommendation
            </h3>
            <p className="text-xs text-emerald-100 max-w-2xl font-sans leading-relaxed">
              Synthesize an expert side-by-side analysis of your shortlisted vehicles. Our AI evaluates battery chemistry, state concessions, price arbitrage, and real-world fast charging speeds to compile buying profiles and award an ultimate winner.
            </p>
          </div>

          <button
            type="button"
            disabled={loading || compareList.length === 0}
            onClick={handleComposeReview}
            className={`px-5 py-3 rounded-xl font-bold font-sans text-xs flex items-center gap-2 shadow-lg transition-all cursor-pointer whitespace-nowrap ${
              loading 
                ? "bg-emerald-950 text-emerald-400 border border-emerald-800/30 cursor-not-allowed"
                : "bg-emerald-400 text-[#091B12] hover:bg-emerald-300 hover:scale-[1.01] active:scale-95"
            }`}
          >
            {loading ? (
              <>
                <RefreshCw size={14} className="animate-spin" /> Composing Review...
              </>
            ) : review ? (
              <>
                <RefreshCw size={14} /> Recompile Analysis
              </>
            ) : (
              <>
                <Sparkles size={14} /> Compose AI Review ({compareList.length} options)
              </>
            )}
          </button>
        </div>

        {compareList.length < 2 && !loading && !review && (
          <div className="mt-4 p-3 bg-emerald-950/40 rounded-lg border border-emerald-900/30 text-emerald-300 text-[11px] font-medium flex items-center gap-1.5">
            <AlertCircle size={13} className="shrink-0" />
            <span>Pro-tip: Add 2 or 3 vehicles to your comparison ledger to unlock full head-to-head comparative metrics.</span>
          </div>
        )}
      </div>

      {/* Loading Block */}
      {loading && (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm flex flex-col items-center justify-center text-center space-y-4">
          <div className="relative">
            <div className="w-12 h-12 rounded-full border-4 border-emerald-100 border-t-emerald-600 animate-spin" />
            <Brain size={20} className="text-emerald-600 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse" />
          </div>
          <div className="space-y-1.5 max-w-md">
            <h4 className="text-sm font-bold text-slate-800">Synthesizing Comparative Analysis</h4>
            <p className="text-xs text-slate-500 min-h-[16px] font-mono tracking-tight">
              {steps[loadingStep]}
            </p>
          </div>
          {/* Simulated progress segments */}
          <div className="flex gap-1.5 w-40">
            {steps.map((_, idx) => (
              <div 
                key={idx} 
                className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                  idx <= loadingStep ? "bg-emerald-500" : "bg-slate-100"
                }`} 
              />
            ))}
          </div>
        </div>
      )}

      {/* Error Block */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-xl text-left flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold text-xs uppercase tracking-wider">Analysis compilation interrupted</h4>
            <p className="text-xs text-red-600 mt-1 leading-relaxed">{error}</p>
          </div>
        </div>
      )}

      {/* Main Review Dashboard Block */}
      {review && !loading && (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="space-y-6 text-left"
        >
          {/* 1. Summary Block */}
          <div className="bg-[#fbfbfa] border border-slate-200/80 rounded-2xl p-6 shadow-xs">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Brain size={16} className="text-emerald-700" />
              <h4 className="text-xs uppercase font-extrabold tracking-widest text-slate-800 font-mono">
                Comparative Executive Summary
              </h4>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed font-sans font-medium mt-3.5">
              {review.summary}
            </p>
          </div>

          {/* 2. Head-to-Head Comparative Pillars */}
          <div className="space-y-3">
            <h4 className="text-xs uppercase font-extrabold tracking-widest text-slate-500 font-mono flex items-center gap-1.5">
              <Scale size={14} className="text-slate-400" /> Comparative Pillars Head-To-Head
            </h4>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {review.comparisonPoints.map((pt, idx) => (
                <div 
                  key={idx} 
                  className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between hover:shadow-md transition-shadow"
                >
                  <div className="space-y-3">
                    <div className="flex justify-between items-start gap-2">
                      <span className="text-[10px] font-black font-mono uppercase bg-slate-50 text-slate-500 px-2 py-0.5 rounded border border-slate-200">
                        Pillar {idx + 1}
                      </span>
                      {pt.winner && pt.winner !== "Tie" && (
                        <span className="text-[10px] bg-emerald-50 text-emerald-800 font-bold px-2 py-0.5 rounded-full flex items-center gap-1 border border-emerald-200">
                          👑 {pt.winner}
                        </span>
                      )}
                    </div>
                    
                    <h5 className="font-serif-editorial font-bold text-slate-900 tracking-tight text-sm">
                      {pt.pillar}
                    </h5>
                    
                    <p className="text-xs text-slate-600 leading-relaxed font-sans">
                      {pt.analysis}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 3. Personalized Persona Matching */}
          <div className="space-y-3">
            <h4 className="text-xs uppercase font-extrabold tracking-widest text-slate-500 font-mono flex items-center gap-1.5">
              <Users size={14} className="text-slate-400" /> Tailored Persona Recommendations
            </h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {review.recommendation.profileMatch.map((prof, idx) => (
                <div 
                  key={idx} 
                  className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5"
                >
                  <div className="flex items-center gap-1.5">
                    <Check size={14} className="text-emerald-600 shrink-0" />
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-tight">
                      {prof.profile}
                    </span>
                  </div>
                  
                  <div className="bg-white border border-slate-200/60 p-2 rounded-lg">
                    <span className="text-[10px] text-slate-400 font-mono uppercase block">Recommended:</span>
                    <strong className="text-xs text-slate-900 font-sans">{prof.recommendedModel}</strong>
                  </div>
                  
                  <p className="text-[11px] text-slate-500 leading-relaxed font-medium">
                    {prof.reason}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* 4. Grand Champion Box */}
          <div className="bg-[#FAFDFB] border-2 border-emerald-600/30 rounded-2xl p-6 text-left relative overflow-hidden shadow-sm">
            {/* Background Accent Logo/Watermark */}
            <div className="absolute right-0 bottom-0 translate-x-1/6 translate-y-1/6 opacity-5 pointer-events-none text-emerald-900 font-bold text-9xl">
              🏆
            </div>

            <div className="flex flex-col md:flex-row justify-between items-start gap-4">
              <div className="space-y-3 max-w-2xl">
                <div className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full font-mono text-[9px] font-black uppercase tracking-wider border border-emerald-250">
                  <Award size={11} /> ULTIMATE SELECTION CHAMPION
                </div>
                
                <h3 className="text-xl sm:text-2xl font-serif-editorial font-bold text-slate-900 tracking-tight leading-none">
                  {review.recommendation.overallWinner}
                </h3>
                
                <p className="text-xs text-slate-600 leading-relaxed font-sans">
                  {review.recommendation.rationale}
                </p>

                <div className="pt-2 flex items-center gap-2">
                  <ThumbsUp size={14} className="text-emerald-600 shrink-0" />
                  <span className="text-xs font-bold text-emerald-900 font-sans italic">
                    "{review.closingVerdict}"
                  </span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};
