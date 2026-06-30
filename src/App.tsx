import React, { useState, useEffect, useRef } from "react";
import {
  Mic,
  MicOff,
  Volume2,
  Settings,
  HelpCircle,
  Play,
  Square,
  Sparkles,
  Smartphone,
  Headphones,
  Sliders,
  Radio,
  Download,
  Trash2,
  Wifi,
  ExternalLink,
} from "lucide-react";
import { AudioSettings } from "./types";
import AudioVisualizer from "./components/AudioVisualizer";
import Metronome from "./components/Metronome";
import PracticePassages from "./components/PracticePassages";
import CallSimulator from "./components/CallSimulator";
import InfoGuide from "./components/InfoGuide";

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
  const [isBluetoothDetected, setIsBluetoothDetected] = useState<boolean>(false);
  const [headphonesConnected, setHeadphonesConnected] = useState<boolean>(false);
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
  const delayAnalyserNodeRef = useRef<AnalyserNode | null>(null);

  // Analyser references for visualization
  const [micAnalyser, setMicAnalyser] = useState<AnalyserNode | null>(null);
  const [delayAnalyser, setDelayAnalyser] = useState<AnalyserNode | null>(null);

  // Recording states
  const [recordingState, setRecordingState] = useState<"idle" | "recording" | "playback">("idle");
  const [recordedBlobUrl, setRecordedBlobUrl] = useState<string | null>(null);
  const [recordingDuration, setRecordingDuration] = useState<number>(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordIntervalRef = useRef<number | null>(null);
  const playbackAudioRef = useRef<HTMLAudioElement | null>(null);

  // Background and WakeLock references
  const wakeLockRef = useRef<any>(null);
  const [wakeLockActive, setWakeLockActive] = useState<boolean>(false);
  const [micPermissionState, setMicPermissionState] = useState<"prompt" | "granted" | "denied">("prompt");
  const [tabActive, setTabActive] = useState<boolean>(true);

  // 1. Monitor device changes and tab visibility
  useEffect(() => {
    // Detect device modifications
    updateAudioDevices();
    navigator.mediaDevices.addEventListener("devicechange", updateAudioDevices);

    // Track tab visibility to warn users if background gets suspended by their browser
    const handleVisibilityChange = () => {
      setTabActive(document.visibilityState === "visible");
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      navigator.mediaDevices.removeEventListener("devicechange", updateAudioDevices);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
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
      if (lowPassFilterRef.current && delayNodeRef.current && delayAnalyserNodeRef.current) {
        try {
          lowPassFilterRef.current.disconnect();
          delayNodeRef.current.disconnect();
        } catch (e) {
          console.warn("Error disconnecting nodes:", e);
        }

        if (settings.delayTime === 0) {
          // Bypass delay node entirely for pure parallel/direct feedback
          lowPassFilterRef.current.connect(delayAnalyserNodeRef.current);
        } else {
          // Route through the delay node
          lowPassFilterRef.current.connect(delayNodeRef.current);
          delayNodeRef.current.connect(delayAnalyserNodeRef.current);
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
      // First, trigger a dry-run permission request to obtain device labels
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

      // Detect Bluetooth and wired headsets by checking labels
      const hasBluetooth = devices.some((d) =>
        d.label.toLowerCase().includes("bluetooth") ||
        d.label.toLowerCase().includes("buds") ||
        d.label.toLowerCase().includes("airpods") ||
        d.label.toLowerCase().includes("hands-free")
      );
      const hasHeadphones = devices.some((d) =>
        d.label.toLowerCase().includes("headphone") ||
        d.label.toLowerCase().includes("headset") ||
        d.label.toLowerCase().includes("earphone") ||
        d.label.toLowerCase().includes("wired") ||
        hasBluetooth
      );

      setIsBluetoothDetected(hasBluetooth);
      setHeadphonesConnected(hasHeadphones);
    } catch (err) {
      console.error("Error fetching audio devices:", err);
    }
  };

  // 2. Core DAF Audio Graph Setup
  const startAudioEngine = async () => {
    try {
      // Stop existing if running
      stopAudioEngine();

      // Request micro permissions explicitly
      const constraints: MediaStreamConstraints = {
        audio: {
          deviceId: settings.inputDeviceId ? { exact: settings.inputDeviceId } : undefined,
          echoCancellation: settings.echoCancellation,
          noiseSuppression: settings.noiseSuppression,
          autoGainControl: settings.autoGainControl,
        },
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      setMicPermissionState("granted");

      // Initialize Web Audio Context optimized for interactive low latency
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const context = new AudioCtx({ latencyHint: "interactive" });
      audioContextRef.current = context;

      // Handle output routing (Chrome/Safari 17+ support)
      if (settings.outputDeviceId && (context as any).setSinkId) {
        await (context as any).setSinkId(settings.outputDeviceId);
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

      // Direct Microphone Analyser
      const micAnalyserNode = context.createAnalyser();
      micAnalyserNode.fftSize = 512;
      micAnalyserNode.smoothingTimeConstant = 0.5;
      setMicAnalyser(micAnalyserNode);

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

      // Delayed Output Analyser
      const delayAnalyserNode = context.createAnalyser();
      delayAnalyserNode.fftSize = 512;
      delayAnalyserNode.smoothingTimeConstant = 0.5;
      delayAnalyserNodeRef.current = delayAnalyserNode;
      setDelayAnalyser(delayAnalyserNode);

      const outputGain = context.createGain();
      outputGain.gain.setValueAtTime(settings.feedbackVolume, context.currentTime);
      outputGainNodeRef.current = outputGain;

      // Build the Audio Graph Routing:
      // Source -> Mic Gain -> Mic Analyser -> Filters -> Delay -> Delay Analyser -> Output Gain -> Speakers
      sourceNode.connect(micGain);
      micGain.connect(micAnalyserNode);
      micAnalyserNode.connect(highPass);
      highPass.connect(lowPass);

      if (settings.delayTime === 0) {
        // Bypass delay node entirely for pure parallel/direct feedback
        lowPass.connect(delayAnalyserNode);
      } else {
        // Route through the delay node
        lowPass.connect(delay);
        delay.connect(delayAnalyserNode);
      }

      delayAnalyserNode.connect(outputGain);
      outputGain.connect(context.destination);

      setIsDafActive(true);
      requestWakeLock();
    } catch (err: any) {
      console.error("Audio engine failed to start:", err);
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
    if (delayAnalyserNodeRef.current) {
      try { delayAnalyserNodeRef.current.disconnect(); } catch (e) {}
      delayAnalyserNodeRef.current = null;
    }
    if (outputGainNodeRef.current) {
      try { outputGainNodeRef.current.disconnect(); } catch (e) {}
      outputGainNodeRef.current = null;
    }

    setMicAnalyser(null);
    setDelayAnalyser(null);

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

  // 3. User Voice Recording (Practice Monitor)
  const startRecording = () => {
    if (!streamRef.current) {
      alert("Please enable DAF first to allow microphone access before recording!");
      return;
    }

    if (recordedBlobUrl) {
      URL.revokeObjectURL(recordedBlobUrl);
      setRecordedBlobUrl(null);
    }

    recordedChunksRef.current = [];
    setRecordingDuration(0);

    // Set up standard MediaRecorder capturing original microphone stream
    try {
      const recorder = new MediaRecorder(streamRef.current);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          recordedChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: "audio/webm;codecs=opus" });
        const url = URL.createObjectURL(blob);
        setRecordedBlobUrl(url);
        setRecordingState("playback");
      };

      recorder.start(100); // chunk every 100ms
      setRecordingState("recording");

      // Set duration interval timer
      recordIntervalRef.current = window.setInterval(() => {
        setRecordingDuration((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      console.error("Could not start voice recorder:", err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recordingState === "recording") {
      mediaRecorderRef.current.stop();
    }

    if (recordIntervalRef.current) {
      clearInterval(recordIntervalRef.current);
      recordIntervalRef.current = null;
    }
  };

  const clearRecording = () => {
    setRecordingState("idle");
    setRecordingDuration(0);
    if (recordedBlobUrl) {
      URL.revokeObjectURL(recordedBlobUrl);
      setRecordedBlobUrl(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 text-slate-800 flex flex-col font-sans">
      {/* Header Banner */}
      <header className="border-b border-slate-100 bg-white/80 backdrop-blur-md sticky top-0 z-50 px-4 py-4 md:px-8 shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-500">
              <Mic className="w-5.5 h-5.5" />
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
            {/* Bluetooth/Headphones Status Badge */}
            <div
              className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl border font-bold ${
                headphonesConnected
                  ? "bg-emerald-50 border-emerald-100 text-emerald-600"
                  : "bg-amber-50 border-amber-100 text-amber-600 animate-pulse"
              }`}
            >
              {headphonesConnected ? (
                <>
                  <Headphones className="w-3.5 h-3.5" /> Connected
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5" /> Connect Headphones!
                </>
              )}
            </div>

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
        {/* Warning if speakers are on */}
        {!headphonesConnected && isDafActive && (
          <div className="bg-amber-50 border border-amber-100 p-4 rounded-2xl flex items-start gap-3 text-amber-800 shadow-sm">
            <Volume2 className="w-5 h-5 flex-shrink-0 mt-0.5 text-amber-500" />
            <div className="text-xs space-y-1">
              <strong className="text-amber-950 block text-sm font-bold">Acoustic Feedback Risk!</strong>
              <p className="font-medium text-slate-600">
                We do not detect headphones or earbuds connected. Playing delayed auditory feedback on external speakers will trigger an extremely loud, sharp feedback loop (screeching). Please plug in wired earphones or connect Bluetooth earbuds immediately.
              </p>
            </div>
          </div>
        )}

        {/* Top Control Block: Grid of Visualizer & Primary Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Main DAF Panel (Left/Left-Middle) */}
          <div className="lg:col-span-7 bg-white border border-slate-100 p-5 rounded-2xl space-y-5 shadow-sm">
            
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

          {/* Right Column: Wave Visualizer & Voice Practice Recorder (Right/Right-Middle) */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            
            {/* Real-time Oscilloscope Visualization */}
            <div className="bg-white border border-slate-100 p-5 rounded-2xl shadow-sm space-y-3">
              <h3 className="font-bold text-sm uppercase tracking-wider text-slate-800">
                Acoustic Latency Waves
              </h3>
              <AudioVisualizer
                micAnalyser={micAnalyser}
                delayAnalyser={delayAnalyser}
                isActive={isDafActive}
              />
              <p className="text-[11px] text-slate-500 leading-relaxed font-mono">
                Observe the offset gap between the direct green line and delayed blue line. Adjust the delay time slider to expand or compress the gap.
              </p>
            </div>

            {/* Voice practice speech recorder */}
            <div className="bg-white border border-slate-100 p-5 rounded-2xl shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h3 className="font-bold text-sm uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                  <Radio className="w-4 h-4 text-emerald-500 animate-pulse" />
                  Voice Practice Monitor
                </h3>
                <span className="text-[10px] font-mono text-slate-400">Record, download & review</span>
              </div>

              {recordingState === "idle" && (
                <button
                  onClick={startRecording}
                  disabled={!isDafActive}
                  className={`w-full py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all ${
                    isDafActive
                      ? "bg-slate-50 hover:bg-slate-100 text-emerald-600 border border-slate-100"
                      : "bg-slate-50/50 border border-slate-100/50 text-slate-400 cursor-not-allowed"
                  }`}
                >
                  <Play className="w-3.5 h-3.5 fill-current" /> Record Speech Session
                </button>
              )}

              {recordingState === "recording" && (
                <div className="bg-rose-50 border border-rose-100 p-4 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs text-rose-600 font-bold font-mono">
                      <span className="w-2 h-2 bg-rose-50 rounded-full animate-ping" />
                      RECORDING ACTIVE
                    </span>
                    <span className="text-xs font-mono font-bold text-rose-700">
                      {Math.floor(recordingDuration / 60)}:{(recordingDuration % 60).toString().padStart(2, "0")}
                    </span>
                  </div>
                  <button
                    onClick={stopRecording}
                    className="w-full py-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs uppercase tracking-wide flex items-center justify-center gap-1.5 shadow-md shadow-rose-100"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" /> Stop and Save Recording
                  </button>
                </div>
              )}

              {recordingState === "playback" && recordedBlobUrl && (
                <div className="bg-emerald-50 border border-emerald-100 p-4 rounded-xl space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-emerald-600 font-bold font-mono">
                      RECORDING SECURED
                    </span>
                    <button
                      onClick={clearRecording}
                      className="p-1 rounded text-slate-400 hover:text-rose-500 hover:bg-slate-100 transition-colors"
                      title="Clear session"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <audio
                    ref={playbackAudioRef}
                    src={recordedBlobUrl}
                    controls
                    className="w-full accent-emerald-600"
                  />

                  <div className="flex gap-2">
                    <a
                      href={recordedBlobUrl}
                      download={`daf-speech-practice-${new Date().toISOString().slice(0,10)}.webm`}
                      className="flex-1 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-emerald-100"
                    >
                      <Download className="w-3.5 h-3.5" /> Download Practice File
                    </a>
                  </div>
                </div>
              )}

              {!isDafActive && recordingState === "idle" && (
                <span className="text-[10px] text-slate-400 block text-center italic font-medium">
                  * Enable DAF audio engine to start vocal recordings.
                </span>
              )}
            </div>

          </div>

        </div>

        {/* Therapy Aids: Practice passages, Call Simulator, Metronome */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <PracticePassages />
          <Metronome audioContext={audioContextRef.current} />
        </div>

        {/* Call simulation feature */}
        <CallSimulator isDafActive={isDafActive} onToggleDaf={toggleDaf} />

        {/* Background running and technical guidance guide */}
        <InfoGuide />

      </main>

      {/* App Footer */}
      <footer className="border-t border-slate-100 bg-white py-6 mt-12 px-4 text-center text-xs text-slate-400 shadow-inner">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px]">
          <span>
            © 2026 StammerCure by codevictech.in • Speech Pacing & stammering therapy.
          </span>
          <span className="flex items-center gap-3 font-mono font-semibold">
            <span>Lat: Low-Latency mode active</span>
            <span>WebAudio API: Integrated</span>
          </span>
        </div>
      </footer>
    </div>
  );
}
