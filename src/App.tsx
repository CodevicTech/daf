import React, { useState, useEffect, useRef } from "react";
import {
  Mic,
  MicOff,
  Volume2,
  Smartphone,
  Headphones,
  Sliders,
  AlertTriangle,
} from "lucide-react";
import { AudioSettings } from "./types";
import Metronome from "./components/Metronome";
import PracticePassages from "./components/PracticePassages";
import appLogo from "./assets/images/stammercure_logo_1783077371363.jpg";

const DEFAULT_SETTINGS: AudioSettings = {
  delayTime: 120, // 120ms is the sweet spot for DAF stammering improvement
  feedbackVolume: 0.8,
  micGain: 1.0,
  echoCancellation: false, // Default false to minimize OS processing latency
  noiseSuppression: false,
  autoGainControl: false,
  lowPassFreq: 3000,
  highPassFreq: 150,
  filterEnabled: true,
  inputDeviceId: "",
  outputDeviceId: "",
};

export default function App() {
  const [settings, setSettings] = useState<AudioSettings>(DEFAULT_SETTINGS);
  const [isDafActive, setIsDafActive] = useState<boolean>(false);
  const [headphonesConnected, setHeadphonesConnected] = useState<boolean>(false);
  const [manualHeadphoneOverride, setManualHeadphoneOverride] = useState<boolean | null>(() => {
    const saved = localStorage.getItem("manualHeadphoneOverride");
    if (saved === "true") return true;
    if (saved === "false") return false;
    return null;
  });
  const [inputDevices, setInputDevices] = useState<MediaDeviceInfo[]>([]);
  const [outputDevices, setOutputDevices] = useState<MediaDeviceInfo[]>([]);
  
  // Audio context and node references
  const audioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const micGainNodeRef = useRef<GainNode | null>(null);
  const lowPassFilterRef = useRef<BiquadFilterNode | null>(null);
  const highPassFilterRef = useRef<BiquadFilterNode | null>(null);
  const delayNodeRef = useRef<DelayNode | null>(null);
  const outputGainNodeRef = useRef<GainNode | null>(null);

  // Background and WakeLock references
  const wakeLockRef = useRef<any>(null);
  const [wakeLockActive, setWakeLockActive] = useState<boolean>(false);
  const [micPermissionState, setMicPermissionState] = useState<"prompt" | "granted" | "denied">("prompt");
  const [audioError, setAudioError] = useState<string | null>(null);
  const [tabActive, setTabActive] = useState<boolean>(true);

  // Compute effective headphone connection status
  const isHeadphoneActive = manualHeadphoneOverride !== null ? manualHeadphoneOverride : headphonesConnected;

  // 1. Monitor device changes, tab visibility, and window focus
  useEffect(() => {
    // Detect device modifications
    updateAudioDevices();
    navigator.mediaDevices.addEventListener("devicechange", updateAudioDevices);

    // Track tab visibility to warn users if background gets suspended by their browser
    const handleVisibilityChange = () => {
      const active = document.visibilityState === "visible";
      setTabActive(active);
      if (active) {
        updateAudioDevices();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    // Track window focus so we poll devices whenever they return to the app
    const handleFocus = () => {
      updateAudioDevices();
    };
    window.addEventListener("focus", handleFocus);

    // Also query current permissions to auto-detect if already granted
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: "microphone" as any }).then((result) => {
        if (result.state === "granted") {
          setMicPermissionState("granted");
          updateAudioDevices();
        }
        const handlePermissionChange = () => {
          if (result.state === "granted") {
            setMicPermissionState("granted");
            updateAudioDevices();
          } else {
            setMicPermissionState(result.state === "denied" ? "denied" : "prompt");
          }
        };
        result.addEventListener("change", handlePermissionChange);
      }).catch((e) => console.warn("Permissions API not fully supported:", e));
    }

    return () => {
      navigator.mediaDevices.removeEventListener("devicechange", updateAudioDevices);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleFocus);
      stopAudioEngine();
      releaseWakeLock();
    };
  }, []);

  // Update parameters instantly when settings change
  useEffect(() => {
    if (isDafActive && audioContextRef.current) {
      const context = audioContextRef.current;
      const time = context.currentTime;

      // Disconnect and route dynamically depending on whether delay is 0
      if (lowPassFilterRef.current && delayNodeRef.current && outputGainNodeRef.current) {
        try {
          lowPassFilterRef.current.disconnect();
          delayNodeRef.current.disconnect();
        } catch (e) {
          console.warn("Error disconnecting nodes:", e);
        }

        if (settings.delayTime === 0) {
          // Bypass delay node entirely for pure parallel/direct feedback
          lowPassFilterRef.current.connect(outputGainNodeRef.current);
        } else {
          // Route through the delay node
          lowPassFilterRef.current.connect(delayNodeRef.current);
          delayNodeRef.connect ? delayNodeRef.current.connect(outputGainNodeRef.current) : (delayNodeRef.current as any).connect(outputGainNodeRef.current);
          delayNodeRef.current.delayTime.setValueAtTime(settings.delayTime / 1000.0, time);
        }
      }

      if (outputGainNodeRef.current) {
        outputGainNodeRef.current.gain.setValueAtTime(settings.feedbackVolume, time);
      }
      if (micGainNodeRef.current) {
        micGainNodeRef.current.gain.setValueAtTime(settings.micGain, time);
      }
      if (highPassFilterRef.current) {
        highPassFilterRef.current.frequency.setValueAtTime(
          settings.filterEnabled ? settings.highPassFreq : 10,
          time
        );
      }
      if (lowPassFilterRef.current) {
        lowPassFilterRef.current.frequency.setValueAtTime(
          settings.filterEnabled ? settings.lowPassFreq : 22000,
          time
        );
      }
    }
  }, [settings, isDafActive]);

  // Request Wake Lock to assist background processing on active sessions
  const requestWakeLock = async () => {
    if ("wakeLock" in navigator) {
      try {
        wakeLockRef.current = await (navigator as any).wakeLock.request("screen");
        setWakeLockActive(true);
        wakeLockRef.current.addEventListener("release", () => {
          setWakeLockActive(false);
        });
      } catch (err) {
        console.warn("Wake Lock request failed:", err);
      }
    }
  };

  const releaseWakeLock = () => {
    if (wakeLockRef.current) {
      wakeLockRef.current.release();
      wakeLockRef.current = null;
      setWakeLockActive(false);
    }
  };

  // Enumerate input and output devices
  const updateAudioDevices = async () => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      
      const inputs = devices.filter((d) => d.kind === "audioinput");
      const outputs = devices.filter((d) => d.kind === "audiooutput");

      setInputDevices(inputs);
      setOutputDevices(outputs);

      // Set defaults if not yet established
      setSettings((prev) => ({
        ...prev,
        inputDeviceId: prev.inputDeviceId || (inputs[0]?.deviceId || ""),
        outputDeviceId: prev.outputDeviceId || (outputs[0]?.deviceId || ""),
      }));

      // Detect headsets by checking labels
      const hasBluetooth = devices.some((d) => {
        const label = d.label.toLowerCase();
        if (!label || label.includes("disconnected") || label.includes("unplugged")) {
          return false;
        }
        // Exclude system virtual routing gateways
        if (
          label.includes("gateway") ||
          label.includes("ag ") ||
          label.includes(" ag") ||
          label.includes("telephony") ||
          label.includes("modem") ||
          label.includes("hfp") ||
          label.includes("hsp") ||
          label.includes("virtual") ||
          label.includes("control")
        ) {
          return false;
        }
        return (
          label.includes("bluetooth") ||
          label.includes("buds") ||
          label.includes("airpods") ||
          label.includes("hands-free") ||
          label.includes("handsfree") ||
          label.includes("wireless") ||
          label.includes("bt-") ||
          label.includes("bt ")
        );
      });

      const hasHeadphones = devices.some((d) => {
        const label = d.label.toLowerCase();
        if (!label || label.includes("disconnected") || label.includes("unplugged")) {
          return false;
        }

        // Filter out built-in audio cards or receivers that falsely claim to be general "Headphones" when unplugged
        const isInternalOrDriver =
          label.includes("built-in") ||
          label.includes("internal") ||
          label.includes("system") ||
          label.includes("realtek") ||
          label.includes("intel") ||
          label.includes("amd") ||
          label.includes("nvidia") ||
          label.includes("virtual") ||
          label.includes("speaker") ||
          label.includes("earpiece") ||
          label.includes("receiver") ||
          label.includes("driver") ||
          label.includes("primary") ||
          label.includes("soundcard") ||
          label.includes("gateway") ||
          label.includes("ag ") ||
          label.includes(" ag") ||
          label.includes("telephony") ||
          label.includes("modem") ||
          label.includes("hfp") ||
          label.includes("hsp") ||
          label.includes("control") ||
          label.includes("default");

        if (isInternalOrDriver && !label.includes("wired") && !label.includes("bluetooth") && !label.includes("earbud")) {
          return false;
        }

        return (
          label.includes("headphone") ||
          label.includes("headset") ||
          label.includes("earphone") ||
          label.includes("wired") ||
          label.includes("earbud") ||
          hasBluetooth
        );
      });

      setHeadphonesConnected(hasHeadphones);
    } catch (err) {
      console.error("Error fetching audio devices:", err);
    }
  };

  // 2. Core DAF Audio Graph Setup
  const startAudioEngine = async () => {
    try {
      setAudioError(null);
      // Stop existing if running
      stopAudioEngine();

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Your browser or connection is not secure (HTTPS is required for microphone access, or browser blocks iframes from mic access). Try opening the application in a new tab.");
      }

      let stream: MediaStream;
      try {
        // Request micro permissions with preferred settings
        const constraints: MediaStreamConstraints = {
          audio: {
            deviceId: settings.inputDeviceId ? { ideal: settings.inputDeviceId } : undefined,
            echoCancellation: settings.echoCancellation,
            noiseSuppression: settings.noiseSuppression,
            autoGainControl: settings.autoGainControl,
          },
        };
        stream = await navigator.mediaDevices.getUserMedia(constraints);
      } catch (firstErr) {
        console.warn("Preferred constraints failed, trying fallback constraints:", firstErr);
        // Fallback: try basic mic request to bypass any device-specific or constraint errors
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }

      streamRef.current = stream;
      setMicPermissionState("granted");

      // Update devices list now that we have permission and device labels are unlocked
      await updateAudioDevices();

      // Initialize Web Audio Context optimized for interactive low latency
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const context = new AudioCtx({ latencyHint: "interactive" });
      audioContextRef.current = context;

      // Handle output routing (Chrome/Safari 17+ support)
      if (settings.outputDeviceId && (context as any).setSinkId) {
        try {
          await (context as any).setSinkId(settings.outputDeviceId);
        } catch (sinkErr) {
          console.warn("setSinkId failed, falling back to default output device:", sinkErr);
        }
      }

      // Resume context if suspended (browser security autoplay policies)
      if (context.state === "suspended") {
        await context.resume();
      }

      // Create Nodes
      const sourceNode = context.createMediaStreamSource(stream);
      sourceNodeRef.current = sourceNode;

      const micGain = context.createGain();
      micGain.gain.setValueAtTime(settings.micGain, context.currentTime);
      micGainNodeRef.current = micGain;

      // Acoustic EQ Filters
      const highPass = context.createBiquadFilter();
      highPass.type = "highpass";
      highPass.frequency.setValueAtTime(settings.filterEnabled ? settings.highPassFreq : 10, context.currentTime);
      highPassFilterRef.current = highPass;

      const lowPass = context.createBiquadFilter();
      lowPass.type = "lowpass";
      lowPass.frequency.setValueAtTime(settings.filterEnabled ? settings.lowPassFreq : 22000, context.currentTime);
      lowPassFilterRef.current = lowPass;

      // DAF Delay Node (with 1 second max buffer size)
      const delay = context.createDelay(1.0);
      delay.delayTime.setValueAtTime(settings.delayTime / 1000.0, context.currentTime);
      delayNodeRef.current = delay;

      const outputGain = context.createGain();
      outputGain.gain.setValueAtTime(settings.feedbackVolume, context.currentTime);
      outputGainNodeRef.current = outputGain;

      // Build the Audio Graph Routing:
      // Source -> Mic Gain -> Filters -> (Delay) -> Output Gain -> Speakers
      sourceNode.connect(micGain);
      micGain.connect(highPass);
      highPass.connect(lowPass);

      if (settings.delayTime === 0) {
        // Bypass delay node entirely for pure parallel/direct feedback
        lowPass.connect(outputGain);
      } else {
        // Route through the delay node
        lowPass.connect(delay);
        delay.connect(outputGain);
      }

      outputGain.connect(context.destination);

      setIsDafActive(true);
      requestWakeLock();
    } catch (err: any) {
      console.error("Audio engine failed to start:", err);
      setAudioError(err.message || String(err));
      setMicPermissionState("denied");
      setIsDafActive(false);
    }
  };

  const stopAudioEngine = () => {
    setIsDafActive(false);
    releaseWakeLock();

    // Disconnect and clean nodes
    if (sourceNodeRef.current) {
      try { sourceNodeRef.current.disconnect(); } catch (e) {}
      sourceNodeRef.current = null;
    }
    if (micGainNodeRef.current) {
      try { micGainNodeRef.current.disconnect(); } catch (e) {}
      micGainNodeRef.current = null;
    }
    if (highPassFilterRef.current) {
      try { highPassFilterRef.current.disconnect(); } catch (e) {}
      highPassFilterRef.current = null;
    }
    if (lowPassFilterRef.current) {
      try { lowPassFilterRef.current.disconnect(); } catch (e) {}
      lowPassFilterRef.current = null;
    }
    if (delayNodeRef.current) {
      try { delayNodeRef.current.disconnect(); } catch (e) {}
      delayNodeRef.current = null;
    }
    if (outputGainNodeRef.current) {
      try { outputGainNodeRef.current.disconnect(); } catch (e) {}
      outputGainNodeRef.current = null;
    }

    // Stop Media tracks
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    // Close AudioContext
    if (audioContextRef.current) {
      if (audioContextRef.current.state !== "closed") {
        audioContextRef.current.close();
      }
      audioContextRef.current = null;
    }
  };

  const toggleDaf = () => {
    if (isDafActive) {
      stopAudioEngine();
    } else {
      startAudioEngine();
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 text-slate-800 flex flex-col font-sans">
      {/* Header Banner */}
      <header className="border-b border-slate-100 bg-white/80 backdrop-blur-md sticky top-0 z-50 px-4 py-4 md:px-8 shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl overflow-hidden border border-slate-100 flex items-center justify-center bg-white shadow-inner">
              <img
                src={appLogo}
                alt="StammerCure Logo"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-slate-800 font-sans">
                  StammerCure
                </h1>
                <span className="text-[10px] bg-sky-50 border border-sky-100 text-sky-600 px-2 py-0.5 rounded-full font-bold">
                  v1.2 Stable
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Professional Delayed Auditory Feedback for Stammering Therapy
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Bluetooth/Headphones Status Badge - Click to manually override */}
            <button
              onClick={() => {
                const nextVal = !isHeadphoneActive;
                setManualHeadphoneOverride(nextVal);
                localStorage.setItem("manualHeadphoneOverride", nextVal ? "true" : "false");
              }}
              title="Click to manually toggle headphone connection status if not detected correctly"
              className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl border font-bold cursor-pointer transition-all ${
                isHeadphoneActive
                  ? "bg-emerald-50 border-emerald-100 text-emerald-600 hover:bg-emerald-100"
                  : "bg-amber-50 border-amber-100 text-amber-600 hover:bg-amber-100 animate-pulse"
              }`}
            >
              {isHeadphoneActive ? (
                <>
                  <Headphones className="w-3.5 h-3.5" /> Connected
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5" /> Connect Headphones!
                </>
              )}
            </button>

            {wakeLockActive && (
              <div className="hidden sm:flex items-center gap-1 bg-slate-100 border border-slate-200 text-slate-500 text-xs px-2.5 py-1.5 rounded-xl font-mono font-bold">
                <Smartphone className="w-3.5 h-3.5 text-sky-500 animate-pulse" /> Always-On
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8 space-y-6">
        {/* Warning if microphone permission is denied or audio engine has error */}
        {(micPermissionState === "denied" || audioError) && (
          <div className="bg-rose-50 border border-rose-100 p-4 rounded-2xl flex items-start gap-3 text-rose-800 shadow-sm animate-fade-in animate-duration-300">
            <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5 text-rose-500" />
            <div className="text-xs space-y-2 w-full">
              <strong className="text-rose-950 block text-sm font-bold">Microphone or Audio Engine Error</strong>
              <p className="font-medium text-slate-600 leading-relaxed">
                StammerCure requires access to your microphone to process delayed auditory feedback in real time. We detected an issue starting the audio streaming graph.
              </p>
              {audioError && (
                <div className="bg-rose-100/40 border border-rose-200/50 text-rose-950 px-3 py-2 rounded-xl font-mono text-[11px] break-words">
                  <strong className="text-rose-900">Error Details:</strong> {audioError}
                </div>
              )}
              <div className="bg-white/80 p-3 rounded-xl border border-rose-100/50 space-y-1.5 text-slate-700">
                <span className="font-bold text-[11px] text-rose-900 block uppercase tracking-wider">Troubleshooting Steps:</span>
                <ul className="list-disc pl-4 space-y-1 font-medium">
                  <li>
                    <strong>Allow Microphone Access:</strong> Click the microphone icon in your browser's address bar (typically next to the web address) and select <strong>"Allow"</strong>.
                  </li>
                  <li>
                    <strong>Open in a New Tab:</strong> Web browsers enforce strict security boundaries. Since this application is running within an iframe preview, your browser may block microphone permissions in the frame. Please click the <strong>"Open in New Tab"</strong> icon in the top right of the application preview toolbar.
                  </li>
                  <li>
                    <strong>Restart Audio Engine:</strong> After granting permission or opening in a new tab, click the <strong>"Start DAF Speech Feedback"</strong> button to begin.
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Warning if speakers are on */}
        {!isHeadphoneActive && isDafActive && (
          <div className="bg-amber-50 border border-amber-100 p-4 rounded-2xl flex items-start gap-3 text-amber-800 shadow-sm">
            <Volume2 className="w-5 h-5 flex-shrink-0 mt-0.5 text-amber-500" />
            <div className="text-xs space-y-1">
              <strong className="text-amber-950 block text-sm font-bold">Acoustic Feedback Risk!</strong>
              <p className="font-medium text-slate-600">
                We do not detect headphones or earbuds connected. Playing delayed auditory feedback on external speakers will trigger an extremely loud, sharp feedback loop (screeching). Please plug in wired earphones or connect Bluetooth earbuds immediately. If connected, click the "Connect Headphones!" badge above to bypass this warning.
              </p>
            </div>
          </div>
        )}

        {/* Main DAF Panel */}
        <div className="max-w-3xl mx-auto w-full bg-white border border-slate-100 p-5 rounded-2xl space-y-5 shadow-sm">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-sky-500" />
                <h2 className="font-bold text-sm uppercase tracking-wider text-slate-800">
                  DAF Settings Dashboard
                </h2>
              </div>
              <span className="text-xs font-mono text-slate-400">Delay Range: 0ms – 500ms</span>
            </div>

            {/* DAF Dynamic Slider Controls */}
            <div className="space-y-4">
              {/* Delay Slider */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-500">Auditory Delay Time</span>
                  <div className="flex items-baseline gap-1 bg-sky-50 border border-sky-100 px-2.5 py-0.5 rounded-lg">
                    <span className="text-xl font-extrabold font-mono text-sky-500">
                      {settings.delayTime}
                    </span>
                    <span className="text-[10px] font-bold text-sky-600 uppercase">ms</span>
                  </div>
                </div>
                <input
                  type="range"
                  min="0"
                  max="500"
                  step="1"
                  value={settings.delayTime}
                  onChange={(e) =>
                    setSettings((prev) => ({ ...prev, delayTime: parseInt(e.target.value, 10) }))
                  }
                  className="w-full h-1.5 rounded-lg bg-slate-200 accent-sky-500 cursor-pointer appearance-none"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-mono pt-1">
                  <span>0ms (Direct)</span>
                  <span className="text-sky-600 font-bold">120ms (Optimal therapy Sweet-spot)</span>
                  <span>500ms (Max)</span>
                </div>
              </div>

              {/* Grid of Volume & Mic Boost sliders */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Output volume */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-500">Feedback Volume</span>
                    <span className="text-xs font-extrabold font-mono text-slate-700">
                      {Math.round(settings.feedbackVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1.5"
                    step="0.05"
                    value={settings.feedbackVolume}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, feedbackVolume: parseFloat(e.target.value) }))
                    }
                    className="w-full h-1.5 rounded-lg bg-slate-200 accent-sky-500 cursor-pointer appearance-none"
                  />
                </div>

                {/* Mic input boost */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-500">Microphone Input Boost</span>
                    <span className="text-xs font-extrabold font-mono text-slate-700">
                      {Math.round(settings.micGain * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="2.5"
                    step="0.1"
                    value={settings.micGain}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, micGain: parseFloat(e.target.value) }))
                    }
                    className="w-full h-1.5 rounded-lg bg-slate-200 accent-sky-500 cursor-pointer appearance-none"
                  />
                </div>
              </div>
            </div>

            {/* Main Power/Toggle Button */}
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={toggleDaf}
                className={`flex-1 py-3.5 px-6 rounded-2xl font-bold flex items-center justify-center gap-3 shadow-md transition-all uppercase text-xs tracking-wider ${
                  isDafActive
                    ? "bg-rose-500 hover:bg-rose-600 text-white shadow-rose-100"
                    : "bg-sky-500 hover:bg-sky-600 text-white shadow-sky-100"
                }`}
              >
                {isDafActive ? (
                  <>
                    <MicOff className="w-5 h-5" /> Stop DAF Speech Feedback
                  </>
                ) : (
                  <>
                    <Mic className="w-5 h-5" /> Start DAF Speech Feedback
                  </>
                )}
              </button>
            </div>

            {/* Audio Signal Processing Toggles (Hidden inside an accordion/settings grid) */}
            <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-100 space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Processing & Device Configuration
                </span>
                <span className="text-[10px] font-mono text-slate-400">Low-Latency Mode Enabled</span>
              </div>

              {/* Hardware processing options */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="flex items-center gap-2 bg-white border border-slate-100 p-2.5 rounded-lg cursor-pointer select-none text-xs text-slate-600 hover:bg-slate-50 hover:text-slate-800">
                  <input
                    type="checkbox"
                    checked={settings.echoCancellation}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, echoCancellation: e.target.checked }))
                    }
                    className="rounded accent-sky-500"
                  />
                  <span>Echo Cancel</span>
                </label>

                <label className="flex items-center gap-2 bg-white border border-slate-100 p-2.5 rounded-lg cursor-pointer select-none text-xs text-slate-600 hover:bg-slate-50 hover:text-slate-800">
                  <input
                    type="checkbox"
                    checked={settings.noiseSuppression}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, noiseSuppression: e.target.checked }))
                    }
                    className="rounded accent-sky-500"
                  />
                  <span>Noise Suppress</span>
                </label>

                <label className="flex items-center gap-2 bg-white border border-slate-100 p-2.5 rounded-lg cursor-pointer select-none text-xs text-slate-600 hover:bg-slate-50 hover:text-slate-800">
                  <input
                    type="checkbox"
                    checked={settings.autoGainControl}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, autoGainControl: e.target.checked }))
                    }
                    className="rounded accent-sky-500"
                  />
                  <span>Auto Gain</span>
                </label>
              </div>

              {/* Advanced EQ Vocal Filters (Filters out hum, harsh wind or beeps) */}
              <div className="border-t border-slate-200/60 pt-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-600">
                    <input
                      type="checkbox"
                      checked={settings.filterEnabled}
                      onChange={(e) =>
                        setSettings((prev) => ({ ...prev, filterEnabled: e.target.checked }))
                      }
                      className="rounded accent-sky-500"
                    />
                    <span>Vocal Equalizer Filters</span>
                  </label>
                  <span className="text-[10px] text-slate-400 font-mono">Filters rumble & hiss</span>
                </div>

                {settings.filterEnabled && (
                  <div className="grid grid-cols-2 gap-3 text-xs pt-1">
                    <div className="bg-white border border-slate-100 p-2 rounded-lg">
                      <div className="flex justify-between text-[10px] text-slate-400 mb-1 font-bold">
                        <span>High-Pass Filter</span>
                        <span className="font-mono text-sky-600">{settings.highPassFreq} Hz</span>
                      </div>
                      <input
                        type="range"
                        min="50"
                        max="500"
                        value={settings.highPassFreq}
                        onChange={(e) =>
                          setSettings((prev) => ({ ...prev, highPassFreq: parseInt(e.target.value) }))
                        }
                        className="w-full accent-sky-500"
                      />
                    </div>

                    <div className="bg-white border border-slate-100 p-2 rounded-lg">
                      <div className="flex justify-between text-[10px] text-slate-400 mb-1 font-bold">
                        <span>Low-Pass Filter</span>
                        <span className="font-mono text-sky-600">{settings.lowPassFreq} Hz</span>
                      </div>
                      <input
                        type="range"
                        min="1500"
                        max="8000"
                        value={settings.lowPassFreq}
                        onChange={(e) =>
                          setSettings((prev) => ({ ...prev, lowPassFreq: parseInt(e.target.value) }))
                        }
                        className="w-full accent-sky-500"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Hardware Device routing list */}
              <div className="border-t border-slate-200/60 pt-3 space-y-2">
                <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">Audio Input Devices</span>
                <select
                  value={settings.inputDeviceId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSettings((prev) => ({ ...prev, inputDeviceId: id }));
                    // Restart engine instantly to switch device if active
                    if (isDafActive) setTimeout(startAudioEngine, 100);
                  }}
                  className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-sky-500 cursor-pointer font-semibold"
                >
                  {inputDevices.map((dev) => (
                    <option key={dev.deviceId} value={dev.deviceId}>
                      {dev.label || `Microphone ${dev.deviceId.slice(0, 5)}`}
                    </option>
                  ))}
                  {inputDevices.length === 0 && (
                    <option value="">No Mic Input Found (Check Permissions)</option>
                  )}
                </select>
              </div>
            </div>

          </div>

        {/* Therapy Aids: Practice passages, Metronome */}
        <div className="max-w-3xl mx-auto w-full grid grid-cols-1 md:grid-cols-2 gap-6">
          <PracticePassages />
          <Metronome audioContext={audioContextRef.current} />
        </div>

      </main>

      {/* App Footer */}
      <footer className="border-t border-slate-100 bg-white py-6 mt-12 px-4 text-center text-xs text-slate-400 shadow-inner">
        <div className="max-w-7xl mx-auto text-center text-[11px]">
          <span>
            © 2026 StammerCure by codevictech.in • Technical Support : 9680118776 • Speech Pacing & stammering therapy.
          </span>
        </div>
      </footer>
    </div>
  );
}
