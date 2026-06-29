import React from "react";
import { Info, Smartphone, Headphones, Wifi, HelpCircle } from "lucide-react";

export default function InfoGuide() {
  return (
    <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm text-slate-800">
      <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
        <div>
          <h3 className="font-bold text-slate-800 flex items-center gap-1.5 text-base">
            <Info className="w-4.5 h-4.5 text-sky-500" />
            Therapy & Technical Guide
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            How to optimize your DAF experience for earphones, background mode, and phone calls
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Earphones & Bluetooth */}
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-2.5">
          <div className="flex items-center gap-2 text-sky-600">
            <Headphones className="w-4 h-4" />
            <h4 className="font-bold text-xs uppercase tracking-wider">Earphone & Bluetooth</h4>
          </div>
          <div className="text-xs text-slate-500 space-y-1.5 leading-relaxed">
            <p>
              <strong className="text-slate-700">⚠️ Headphone Requirement:</strong> Never run DAF on open speakers. It will create immediate, high-pitched screeching audio feedback.
            </p>
            <p>
              <strong className="text-slate-700">📶 Bluetooth Latency:</strong> Bluetooth earbuds inherently introduce 100ms–250ms of hardware latency.
            </p>
            <p>
              <em className="text-slate-600 font-medium">Pro-Tip:</em> If using Bluetooth, set the app's DAF slider lower (e.g., <strong className="text-sky-600">50ms–100ms</strong>) to reach the ideal therapeutic delay target of <strong className="text-emerald-600">150ms–250ms</strong>. For zero-added jitter, use a wired headset.
            </p>
          </div>
        </div>

        {/* Card 2: Background Running */}
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-2.5">
          <div className="flex items-center gap-2 text-emerald-600">
            <Smartphone className="w-4 h-4" />
            <h4 className="font-bold text-xs uppercase tracking-wider">Running in Background</h4>
          </div>
          <div className="text-xs text-slate-500 space-y-1.5 leading-relaxed">
            <p>
              <strong className="text-slate-700">🛡️ Wake Lock:</strong> While the DAF engine is active, the app requests a Web Wake Lock to prevent your phone screen from sleeping.
            </p>
            <p>
              <strong className="text-slate-700">📱 Mobile OS Backgrounding:</strong>
              Modern browsers allow active audio streams to persist when the screen is locked, provided you don't close the browser app.
            </p>
            <p>
              <em className="text-slate-600 font-medium">Settings Tip:</em> Ensure you allow browser microphone permissions in the background. If audio gets cut off, disable battery optimization profiles for your browser app in your phone settings.
            </p>
          </div>
        </div>

        {/* Card 3: Call Usage Instructions */}
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-2.5">
          <div className="flex items-center gap-2 text-amber-600">
            <Wifi className="w-4 h-4" />
            <h4 className="font-bold text-xs uppercase tracking-wider">Using DAF During Calls</h4>
          </div>
          <div className="text-xs text-slate-500 space-y-1.5 leading-relaxed">
            <p>
              <strong className="text-slate-700">📞 Phone Call Hardware Lock:</strong>
              Mobile cellular networks (GSM/LTE/5G) lock the microphone exclusively on Android and iOS. Standard browsers cannot capture your voice while a native phone call is running.
            </p>
            <p>
              <strong className="text-slate-700">💻 Workarounds for Calls:</strong>
            </p>
            <ul className="list-disc pl-4 space-y-1 text-slate-500">
              <li>Use the integrated <strong className="text-slate-700 font-semibold">Call Simulator</strong> inside this app to practice.</li>
              <li>Run the DAF app on a laptop/PC while taking calls, where browsers can share mic access easily.</li>
              <li>Use secondary software like WhatsApp/Discord where web-based audio can sometimes run simultaneously.</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Therapy Explanation banner */}
      <div className="mt-4 bg-sky-50/50 border border-sky-100 p-3.5 rounded-xl flex gap-3">
        <HelpCircle className="w-5 h-5 text-sky-500 flex-shrink-0 mt-0.5" />
        <div className="text-xs text-slate-600 leading-relaxed">
          <strong className="text-sky-700 block mb-1 font-bold">What is DAF and how does it help?</strong>
          Delayed Auditory Feedback (DAF) plays your voice back to you with a slight delay. This triggers the brain's speech motor cortex, prompting you to speak more slowly and stretch out your vowel sounds (prolonged speech). This scientifically proven distraction bypasses the neurological pathways that cause stutter blocks, inducing high fluency in people who stammer. Set it to <strong className="text-sky-700">100ms–200ms</strong> for general speaking practice.
        </div>
      </div>
    </div>
  );
}
