import React, { useState, useEffect } from "react";
import { BookOpen, ChevronRight, ChevronLeft, RefreshCw, Sparkles, WifiOff, Globe, AlignLeft } from "lucide-react";
import { PracticePassage } from "../types";
import { fetchDailyNews } from "../lib/dailyNews";

export default function PracticePassages() {
  const [selectedCategory, setSelectedCategory] = useState<string>("All News");
  const [activePassageIndex, setActivePassageIndex] = useState<number>(0);
  const [fontSize, setFontSize] = useState<number>(18); // default comfortable read font
  const [highlightedSentence, setHighlightedSentence] = useState<string>(""); // track unique sentence path

  // Daily News states
  const [dailyNews, setDailyNews] = useState<PracticePassage[]>([]);
  const [syncStatus, setSyncStatus] = useState<{
    source: "gemini" | "local-sync" | "fallback" | null;
    syncedAt: string | null;
  }>({ source: null, syncedAt: null });
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Auto-sync news on mount
  useEffect(() => {
    handleSyncNews();
  }, []);

  const handleSyncNews = async () => {
    setIsSyncing(true);
    try {
      const result = await fetchDailyNews();
      setDailyNews(result.articles);
      setSyncStatus({
        source: result.source,
        syncedAt: result.syncedAt
      });
      setActivePassageIndex(0);
      setHighlightedSentence("");
    } catch (error) {
      console.error("Failed to sync daily news articles:", error);
    } finally {
      setIsSyncing(false);
    }
  };

  const filteredPassages = selectedCategory === "All News"
    ? dailyNews
    : dailyNews.filter(p => p.category === selectedCategory);

  const currentPassage = filteredPassages[activePassageIndex] || filteredPassages[0];

  // Word count utility
  const getWordCount = (text: string) => {
    if (!text) return 0;
    return text.trim().split(/\s+/).filter(Boolean).length;
  };

  // Split passage text into paragraphs, then sentences
  const paragraphs = currentPassage ? currentPassage.text.split(/\n\n+/) : [];

  const handlePrev = () => {
    setHighlightedSentence("");
    setActivePassageIndex((prev) => (prev > 0 ? prev - 1 : filteredPassages.length - 1));
  };

  const handleNext = () => {
    setHighlightedSentence("");
    setActivePassageIndex((prev) => (prev < filteredPassages.length - 1 ? prev + 1 : 0));
  };

  const handleCategoryChange = (category: string) => {
    setHighlightedSentence("");
    setSelectedCategory(category);
    setActivePassageIndex(0);
  };

  return (
    <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm text-slate-800">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="font-bold text-slate-800 flex items-center gap-1.5 text-base">
            <BookOpen className="w-4 h-4 text-sky-500" />
            Speech Practice News Library
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Read comprehensive, long-form news aloud slowly with active delay feedback
          </p>
        </div>

        {/* Font size adjustment */}
        <div className="flex items-center gap-1.5 text-xs bg-slate-50 p-1.5 rounded-lg border border-slate-100">
          <span className="text-slate-500 pl-1">Size:</span>
          <button
            onClick={() => setFontSize(Math.max(14, fontSize - 2))}
            className="w-6 h-6 rounded bg-white border border-slate-200 hover:bg-slate-50 transition-colors text-xs flex items-center justify-center font-bold text-slate-700"
          >
            A-
          </button>
          <span className="w-5 text-center font-mono font-semibold text-slate-800">{fontSize}</span>
          <button
            onClick={() => setFontSize(Math.min(26, fontSize + 2))}
            className="w-6 h-6 rounded bg-white border border-slate-200 hover:bg-slate-50 transition-colors text-xs flex items-center justify-center font-bold text-slate-700"
          >
            A+
          </button>
        </div>
      </div>

      {/* Category selector */}
      <div className="flex items-center justify-between gap-2 overflow-x-auto pb-2 mb-4 border-b border-slate-100 scrollbar-thin">
        <div className="flex gap-1.5">
          {["All News", "Technology", "Environment"].map((cat) => (
            <button
              key={cat}
              onClick={() => handleCategoryChange(cat)}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg whitespace-nowrap transition-all ${
                selectedCategory === cat
                  ? "bg-sky-500 text-white shadow-md shadow-sky-100"
                  : "bg-slate-50 border border-slate-100 text-slate-500 hover:text-slate-800 hover:bg-slate-100"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        
        {/* Dynamic Sync Live Button on the Right */}
        <button
          onClick={handleSyncNews}
          disabled={isSyncing}
          className="px-2.5 py-1.5 text-[11px] font-bold bg-slate-50 hover:bg-slate-100 active:bg-slate-200 border border-slate-100 text-slate-700 rounded-lg flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${isSyncing ? "animate-spin text-sky-500" : ""}`} />
          {isSyncing ? "Syncing..." : "Sync Live News"}
        </button>
      </div>

      {/* Dynamic News Sync Status Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 border border-slate-100 rounded-xl p-3 mb-4 text-xs">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
              syncStatus.source === "gemini" ? "bg-purple-400" : syncStatus.source === "fallback" ? "bg-amber-400" : "bg-sky-400"
            }`}></span>
            <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
              syncStatus.source === "gemini" ? "bg-purple-500" : syncStatus.source === "fallback" ? "bg-amber-500" : "bg-sky-500"
            }`}></span>
          </span>
          <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
            <span className="font-semibold text-slate-700 flex items-center gap-1">
              {syncStatus.source === "gemini" ? (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-purple-500 fill-purple-100" />
                  <span className="text-purple-700">Gemini AI Live Synced</span>
                </>
              ) : syncStatus.source === "local-sync" ? (
                <>
                  <Globe className="w-3.5 h-3.5 text-sky-500" />
                  <span className="text-sky-700">Server News Synced</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-amber-500" />
                  <span className="text-amber-700 font-semibold">Offline Daily Seeded</span>
                </>
              )}
            </span>
            <span className="text-slate-400 font-mono text-[10px] hidden sm:inline">|</span>
            <span className="text-slate-500 text-[10px]">
              Updated: <span className="font-mono font-medium">{syncStatus.syncedAt || "Syncing..."}</span>
            </span>
          </div>
        </div>
        
        {/* Dynamic current news article info */}
        {currentPassage && (
          <div className="text-slate-500 text-[11px] flex items-center gap-1.5 font-medium">
            <AlignLeft className="w-3.5 h-3.5 text-slate-400" />
            <span>Target Length: <strong className="text-slate-700 font-semibold">200-250 words</strong></span>
            <span className="text-slate-300">|</span>
            <span>Actual: <strong className="text-sky-600 font-bold">{getWordCount(currentPassage.text)} words</strong></span>
          </div>
        )}
      </div>

      {/* Main Passage Panel */}
      {dailyNews.length === 0 && isSyncing ? (
        <div className="py-12 flex flex-col items-center justify-center space-y-3 bg-slate-50/50 rounded-xl border border-slate-100">
          <RefreshCw className="w-8 h-8 text-sky-500 animate-spin" />
          <p className="text-xs text-slate-500 font-medium">Synchronizing latest Technology & Environmental articles...</p>
        </div>
      ) : currentPassage ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-slate-50/50 p-3 rounded-xl border border-slate-100/80">
            <div>
              <span className="text-[10px] font-mono tracking-widest uppercase text-sky-600 font-bold block">
                {currentPassage.category}
              </span>
              <h4 className="font-bold text-slate-800 text-sm mt-0.5">
                {currentPassage.title}
              </h4>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                  currentPassage.difficulty === "Easy"
                    ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                    : currentPassage.difficulty === "Medium"
                    ? "bg-amber-50 text-amber-600 border-amber-100"
                    : "bg-rose-50 text-rose-600 border-rose-100"
                }`}
              >
                {currentPassage.difficulty}
              </span>

              <div className="flex gap-1">
                <button
                  onClick={handlePrev}
                  className="p-1.5 rounded-lg bg-white border border-slate-100 hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={handleNext}
                  className="p-1.5 rounded-lg bg-white border border-slate-100 hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Interactive sentence focus text area with paragraph structures */}
          <div
            className="bg-slate-50/50 border border-slate-100/85 rounded-xl p-5 md:p-6 min-h-[300px] flex flex-col gap-6 leading-relaxed text-left justify-start"
            style={{ fontSize: `${fontSize}px` }}
          >
            {paragraphs.map((paragraphText, pIdx) => {
              // Split paragraph into sentences
              const sentences = paragraphText.split(/(?<=[.!?])\s+/);
              return (
                <p key={pIdx} className="flex flex-wrap gap-x-1.5 gap-y-1 select-none">
                  {sentences.map((sentence, sIdx) => {
                    const sentenceKey = `${pIdx}-${sIdx}`;
                    const isSelected = highlightedSentence === sentenceKey;
                    return (
                      <span
                        key={sIdx}
                        onClick={() => setHighlightedSentence(isSelected ? "" : sentenceKey)}
                        className={`cursor-pointer rounded-md px-1 py-0.5 transition-all duration-200 ${
                          isSelected
                            ? "bg-sky-100 text-sky-900 ring-1 ring-sky-300 scale-[1.01] font-semibold"
                            : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/50"
                        }`}
                      >
                        {sentence}
                      </span>
                    );
                  })}
                </p>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between text-[11px] text-slate-400 font-mono px-1 gap-2">
            <span>
              Passage {activePassageIndex + 1} of {filteredPassages.length}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded bg-sky-100 border border-sky-300" />
              Click any sentence to highlight and focus your speech pacing.
            </span>
          </div>
        </div>
      ) : (
        <div className="py-12 text-center bg-slate-50/50 rounded-xl border border-slate-100">
          <p className="text-xs text-slate-400">No daily news passages loaded. Click 'Sync Live' to reload.</p>
        </div>
      )}
    </div>
  );
}
