import React, { useState, useEffect, useRef } from "react";
import { Phone, PhoneOff, User, Play, RotateCcw, Volume2, MessageSquare, AlertCircle } from "lucide-react";
import { CallScenario } from "../types";

const scenarios: CallScenario[] = [
  {
    id: "sc1",
    callerName: "Pizzeria Assistant",
    role: "Food Ordering Service",
    initialPrompt: "Thanks for calling Pizza Bella! What can I get started for you today?",
    responses: [
      "Excellent. What crust would you like? Thin crust, gluten-free, or stuffed crust?",
      "Great choice. And will that be for delivery or pick up?",
      "Got it. What is the delivery address, and may I have your name, please?",
      "Perfect. Your order is confirmed and will arrive in 30 minutes. Thank you so much!"
    ]
  },
  {
    id: "sc2",
    callerName: "Sarah (HR Manager)",
    role: "Job Interview Practice",
    initialPrompt: "Hello! Thank you for joining the call today. To start off, could you tell me a little bit about yourself?",
    responses: [
      "That's wonderful experience. Why do you feel you are the best fit for this role?",
      "Very interesting. How do you handle stressful situations or tight deadlines at work?",
      "Thank you for sharing that. Do you have any questions for me about the company or team?",
      "It was a pleasure speaking with you today! We'll reach out with next steps by Friday."
    ]
  },
  {
    id: "sc3",
    callerName: "Tech Support Helpdesk",
    role: "Broadband Connection Support",
    initialPrompt: "Support Desk, my name is Alex. I understand you're experiencing some internet dropouts. Can you describe what the lights on your router are doing?",
    responses: [
      "I see. Let's start by power-cycling the modem. Could you turn it off at the wall for ten seconds?",
      "Now that it is booted back up, can you open a browser tab and tell me if you can load a page?",
      "Awesome, looks like the line signal is back to green on my end. Is there anything else I can assist with?"
    ]
  }
];

interface CallSimulatorProps {
  isDafActive: boolean;
  onToggleDaf: () => void;
}

export default function CallSimulator({ isDafActive, onToggleDaf }: CallSimulatorProps) {
  const [activeScenarioId, setActiveScenarioId] = useState<string>("sc1");
  const [callState, setCallState] = useState<"idle" | "ringing" | "connected">("idle");
  const [currentStep, setCurrentStep] = useState<number>(-1); // -1 is greeting, 0+ are consecutive lines
  const [callDuration, setCallDuration] = useState<number>(0);
  const [ttsSupported, setTtsSupported] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);

  const durationIntervalRef = useRef<number | null>(null);
  const scenario = scenarios.find((s) => s.id === activeScenarioId) || scenarios[0];

  useEffect(() => {
    if ("speechSynthesis" in window) {
      setTtsSupported(true);
    }
  }, []);

  // Handle call timer
  useEffect(() => {
    if (callState === "connected") {
      setCallDuration(0);
      durationIntervalRef.current = window.setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    } else {
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
        durationIntervalRef.current = null;
      }
    }
    return () => {
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
      }
    };
  }, [callState]);

  const speakText = (text: string) => {
    if (!ttsSupported) return;
    window.speechSynthesis.cancel(); // Stop any ongoing speech
    
    const utterance = new SpeechSynthesisUtterance(text);
    // Find a nice natural voice if available
    const voices = window.speechSynthesis.getVoices();
    const premiumVoice = voices.find(
      (v) => v.name.includes("Google") || v.name.includes("Natural") || v.name.includes("Samantha")
    );
    if (premiumVoice) utterance.voice = premiumVoice;

    utterance.rate = 0.95; // Slightly slower speech is better for stammering therapy context
    utterance.pitch = 1.0;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  const handleStartCall = () => {
    setCallState("ringing");
    setCurrentStep(-1);
    
    // Simulate short ringing delay before answering
    setTimeout(() => {
      setCallState("connected");
      // Enable DAF automatically when call is answered, since the user is practicing speaking!
      if (!isDafActive) {
        onToggleDaf();
      }
      // Speak the initial greeting
      speakText(scenario.initialPrompt);
    }, 2000);
  };

  const handleNextStep = () => {
    const nextStep = currentStep + 1;
    if (nextStep < scenario.responses.length) {
      setCurrentStep(nextStep);
      speakText(scenario.responses[nextStep]);
    } else {
      // Call completed
      handleEndCall();
    }
  };

  const handleEndCall = () => {
    setCallState("idle");
    setCurrentStep(-1);
    setIsSpeaking(false);
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, "0");
    const s = (secs % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  return (
    <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm text-slate-800">
      <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
        <div>
          <h3 className="font-bold text-slate-800 flex items-center gap-1.5 text-base">
            <Phone className="w-4 h-4 text-sky-500" />
            Interactive Call Simulator
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Simulate realistic phone calls to practice real-life verbal fluency under pressure
          </p>
        </div>
      </div>

      {callState === "idle" && (
        <div className="space-y-4">
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
            <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-widest mb-2 font-bold">
              Select Call Scenario
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {scenarios.map((sc) => (
                <button
                  key={sc.id}
                  onClick={() => setActiveScenarioId(sc.id)}
                  className={`p-3 rounded-lg border text-left transition-all ${
                    activeScenarioId === sc.id
                      ? "bg-sky-50 border-sky-300 text-sky-900"
                      : "bg-white border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  <span className={`text-[10px] uppercase font-mono font-bold block mb-0.5 ${
                    activeScenarioId === sc.id ? "text-sky-600" : "text-slate-400"
                  }`}>
                    {sc.role}
                  </span>
                  <span className={`font-bold text-xs block ${
                    activeScenarioId === sc.id ? "text-sky-950" : "text-slate-700"
                  }`}>{sc.callerName}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-sky-500 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-slate-500 leading-relaxed">
              <span className="text-slate-700 font-bold block mb-0.5">Therapeutic Guidance:</span>
              Phone calls are a strong verbal stutter trigger. Use this simulator to build calm muscle memory. Ensure DAF is active, speak in a slow steady monotone, release initial consonants lightly, and respond on your breath.
            </div>
          </div>

          <button
            onClick={handleStartCall}
            className="w-full py-3 bg-sky-500 hover:bg-sky-600 text-white font-bold rounded-xl flex items-center justify-center gap-2 shadow-md shadow-sky-100 uppercase text-xs tracking-wider transition-all"
          >
            <Phone className="w-4 h-4 fill-white" /> Initiate Practice Call
          </button>
        </div>
      )}

      {callState === "ringing" && (
        <div className="flex flex-col items-center justify-center py-10 bg-slate-50 rounded-xl border border-slate-100 animate-pulse">
          <div className="w-16 h-16 rounded-full bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-500 mb-4">
            <Phone className="w-8 h-8 animate-bounce" />
          </div>
          <span className="text-sm font-bold text-slate-800">Dialing...</span>
          <span className="text-xs text-slate-500 mt-1">Calling {scenario.callerName} ({scenario.role})</span>
          <button
            onClick={handleEndCall}
            className="mt-6 px-4 py-2 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors"
          >
            <PhoneOff className="w-3.5 h-3.5" /> Cancel Call
          </button>
        </div>
      )}

      {callState === "connected" && (
        <div className="bg-slate-50/50 border border-slate-100 rounded-xl p-5 md:p-6 space-y-5">
          {/* Active Call Header */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-500">
                <User className="w-4.5 h-4.5" />
              </div>
              <div>
                <div className="font-bold text-[10px] text-slate-400 uppercase tracking-wider">Active Call</div>
                <div className="font-bold text-sm text-slate-800">{scenario.callerName} ({scenario.role})</div>
              </div>
            </div>

            <div className="flex flex-col items-end font-mono">
              <span className="text-xs font-bold text-emerald-500 animate-pulse">● Connected</span>
              <span className="text-[10px] text-slate-400 mt-0.5">{formatTime(callDuration)}</span>
            </div>
          </div>

          {/* Dialog bubble */}
          <div className="space-y-4 min-h-[140px] flex flex-col justify-center">
            <div className="flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-500 flex-shrink-0 mt-0.5">
                <MessageSquare className="w-3.5 h-3.5" />
              </div>
              <div className="flex-1 bg-white border border-slate-100 rounded-2xl p-4 relative">
                {/* Speech bubble arrow */}
                <div className="absolute left-0 top-3.5 -translate-x-[5px] rotate-45 w-2 h-2 bg-white border-l border-b border-slate-100" />
                
                <span className="text-[10px] font-mono text-sky-600 font-bold block mb-1 uppercase tracking-wide">
                  {scenario.callerName}:
                </span>
                <p className="text-sm md:text-base text-slate-800 font-semibold leading-relaxed">
                  {currentStep === -1 ? scenario.initialPrompt : scenario.responses[currentStep]}
                </p>

                {isSpeaking && (
                  <div className="flex items-center gap-1.5 mt-2.5 text-xs text-sky-500 font-mono">
                    <span className="w-1.5 h-1.5 bg-sky-500 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="w-1.5 h-1.5 bg-sky-500 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="w-1.5 h-1.5 bg-sky-500 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                    Caller speaking...
                  </div>
                )}
              </div>
            </div>

            {/* Prompt for user to reply */}
            {!isSpeaking && (
              <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3.5 flex items-start gap-3 text-xs text-emerald-800">
                <span className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5 animate-ping flex-shrink-0" />
                <div className="space-y-1">
                  <span className="font-bold text-emerald-600 uppercase tracking-widest font-mono text-[9px] block">
                    Your Turn To Speak
                  </span>
                  <p className="leading-relaxed font-semibold">
                    Speak slowly into your microphone. DAF delay feedback is actively assisting you. Focus on stretching the first vowel.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Interactive controls */}
          <div className="flex flex-col sm:flex-row gap-2 border-t border-slate-100 pt-4">
            <button
              onClick={handleNextStep}
              disabled={isSpeaking}
              className={`flex-1 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all ${
                isSpeaking
                  ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                  : "bg-sky-500 hover:bg-sky-600 text-white shadow-md shadow-sky-100"
              }`}
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {currentStep === scenario.responses.length - 1 ? "Complete Call" : "Next Caller Response"}
            </button>

            <button
              onClick={() => speakText(currentStep === -1 ? scenario.initialPrompt : scenario.responses[currentStep])}
              className="py-2.5 px-4 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs uppercase tracking-wide flex items-center justify-center gap-1.5 transition-colors"
            >
              <Volume2 className="w-3.5 h-3.5" /> Replay Voice
            </button>

            <button
              onClick={handleEndCall}
              className="py-2.5 px-4 rounded-xl bg-rose-50 border border-rose-100 hover:bg-rose-100 text-rose-600 font-bold text-xs uppercase tracking-wide flex items-center justify-center gap-1.5 transition-all"
            >
              <PhoneOff className="w-3.5 h-3.5" /> Hang Up
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
