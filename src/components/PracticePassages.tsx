import React, { useState } from "react";
import { BookOpen, ChevronRight, ChevronLeft, Volume2 } from "lucide-react";
import { PracticePassage } from "../types";

const curations: PracticePassage[] = [
  {
    id: "p1",
    title: "Diaphragmatic Breathing Release",
    category: "Stammering Therapy",
    difficulty: "Easy",
    text: "Before I speak, I release all physical tension. I take a gentle, deep breath into my abdomen. As the air naturally flows out, I let my voice carry softly upon it. I speak slowly, lengthening my initial vowel sounds. There is no rush; my thoughts flow steadily, just like my breath. Each word has its own space. I am in full control of my voice.",
  },
  {
    id: "p2",
    title: "The Steady Flowing Stream",
    category: "Stammering Therapy",
    difficulty: "Medium",
    text: "A river flows gracefully because it adapts to every curve. When speaking, I let my words glide together smoothly. I do not push or force the sound. If I encounter a difficult sound, I pause slightly, relax my vocal cords, blow a tiny stream of air, and allow the word to slip out on a soft wave of breath. Continuous phonation connects one word directly to the next, like water trickling over smooth pebbles.",
  },
  {
    id: "p3",
    title: "Consonant Light Contacts",
    category: "Stammering Therapy",
    difficulty: "Hard",
    text: "Priceless pearls are polished slowly. To speak effortlessly, I use light articulatory contacts. I touch my lips and tongue together as gently as possible, like a feather brushing against silk. Hard sounds like b, p, t, d, and k are transformed into soft, airy releases. I let the consonants kiss and go, focusing on the continuous vibration of the beautiful vowels that carry my message.",
  },
  {
    id: "t1",
    title: "The Subtle Woodcutter",
    category: "Tongue Twisters",
    difficulty: "Medium",
    text: "How much wood would a woodchuck chuck, if a woodchuck could chuck wood? He would chuck, he would, as much as he could, and chuck as much wood as a woodchuck would, if a woodchuck could chuck wood. (Focus on light contacts for the 'W' and 'Ch' sounds).",
  },
  {
    id: "t2",
    title: "Sally's Seaside Business",
    category: "Tongue Twisters",
    difficulty: "Hard",
    text: "She sells seashells by the seashore. The shells she sells are surely seashells. So if she sells shells on the seashore, I'm sure she sells seashore shells. (Sibilant practice; lengthen the 'S' and 'Sh' sounds softly).",
  },
  {
    id: "d1",
    title: "Answering the Telephone",
    category: "Daily Conversations",
    difficulty: "Easy",
    text: "Hello! This is [Your Name] speaking. Thank you so much for calling. I hope you are having a wonderful day. How can I help you? I would be happy to discuss that with you. Let me gather the details.",
  },
  {
    id: "d2",
    title: "Ordering Coffee Comfortably",
    category: "Daily Conversations",
    difficulty: "Easy",
    text: "Good morning! I would like to order a warm cappuccino with oat milk, please. I would also like a blueberry muffin. Thank you. Yes, that is for takeaway. Have a fantastic day!",
  }
];

export default function PracticePassages() {
  const [selectedCategory, setSelectedCategory] = useState<string>("Stammering Therapy");
  const [activePassageIndex, setActivePassageIndex] = useState<number>(0);
  const [fontSize, setFontSize] = useState<number>(18); // default comfortable read font
  const [highlightedSentence, setHighlightedSentence] = useState<number>(-1);

  const filteredPassages = curations.filter(p => p.category === selectedCategory);
  const currentPassage = filteredPassages[activePassageIndex] || filteredPassages[0];

  // Split passage text into sentences for line-by-line reading focus
  const sentences = currentPassage ? currentPassage.text.split(/(?<=[.!?])\s+/) : [];

  const handlePrev = () => {
    setHighlightedSentence(-1);
    setActivePassageIndex((prev) => (prev > 0 ? prev - 1 : filteredPassages.length - 1));
  };

  const handleNext = () => {
    setHighlightedSentence(-1);
    setActivePassageIndex((prev) => (prev < filteredPassages.length - 1 ? prev + 1 : 0));
  };

  const handleCategoryChange = (category: string) => {
    setHighlightedSentence(-1);
    setSelectedCategory(category);
    setActivePassageIndex(0);
  };

  return (
    <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm text-slate-800">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="font-bold text-slate-800 flex items-center gap-1.5 text-base">
            <BookOpen className="w-4 h-4 text-sky-500" />
            Speech Practice Library
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Read aloud slowly with active delay feedback to practice fluency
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
      <div className="flex gap-1.5 overflow-x-auto pb-2 mb-4 border-b border-slate-100 scrollbar-thin">
        {["Stammering Therapy", "Tongue Twisters", "Daily Conversations"].map((cat) => (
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

      {/* Main Passage Panel */}
      {currentPassage && (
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
                  className="p-1.5 rounded-lg bg-white border border-slate-100 hover:bg-slate-50 text-slate-600 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={handleNext}
                  className="p-1.5 rounded-lg bg-white border border-slate-100 hover:bg-slate-50 text-slate-600 transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Interactive sentence focus text area */}
          <div
            className="bg-slate-50/50 border border-slate-100/85 rounded-xl p-5 md:p-6 min-h-[160px] flex flex-col justify-center leading-relaxed"
            style={{ fontSize: `${fontSize}px` }}
          >
            <div className="flex flex-wrap gap-x-1.5 gap-y-2 select-none">
              {sentences.map((sentence, sIdx) => {
                const isSelected = highlightedSentence === sIdx;
                return (
                  <span
                    key={sIdx}
                    onClick={() => setHighlightedSentence(isSelected ? -1 : sIdx)}
                    className={`cursor-pointer rounded-md px-1.5 py-0.5 transition-all duration-250 ${
                      isSelected
                        ? "bg-sky-100 text-sky-800 ring-1 ring-sky-300 scale-[1.01] font-semibold"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/50"
                    }`}
                  >
                    {sentence}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono px-1">
            <span>
              Passage {activePassageIndex + 1} of {filteredPassages.length}
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-2 h-2 rounded bg-sky-100 border border-sky-300" />
              Click any sentence to focus your reading pacing.
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
