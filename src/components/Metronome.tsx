import React, { useState, useEffect, useRef } from "react";
import { Play, Square, Volume2, VolumeX, Flame } from "lucide-react";

interface MetronomeProps {
  audioContext: AudioContext | null;
}

export default function Metronome({ audioContext }: MetronomeProps) {
  const [bpm, setBpm] = useState<number>(80);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [currentBeat, setCurrentBeat] = useState<number>(0);

  const timerRef = useRef<number | null>(null);
  const nextTickTimeRef = useRef<number>(0);
  const beatRef = useRef<number>(0);

  // Stop metronome when component unmounts
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  // Handle metronome tick scheduling
  const scheduleTick = (beatNumber: number, time: number) => {
    if (!audioContext || !soundEnabled) return;

    // Create custom wooden block oscillator sound
    const osc = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    osc.connect(gainNode);
    gainNode.connect(audioContext.destination);

    // High wood-block sound for beat 1, lower for other beats
    if (beatNumber === 0) {
      osc.frequency.setValueAtTime(1000, time);
    } else {
      osc.frequency.setValueAtTime(750, time);
    }

    // Short wooden-click decay envelope
    gainNode.gain.setValueAtTime(0.08, time);
    gainNode.gain.exponentialRampToValueAtTime(0.001, time + 0.08);

    osc.start(time);
    osc.stop(time + 0.1);
  };

  const startMetronome = () => {
    if (!audioContext) return;

    if (audioContext.state === "suspended") {
      audioContext.resume();
    }

    setIsPlaying(true);
    beatRef.current = 0;
    setCurrentBeat(0);
    nextTickTimeRef.current = audioContext.currentTime + 0.05;

    // Fast scheduler polling loop (runs every 25ms to schedule audio accurately)
    timerRef.current = window.setInterval(() => {
      const scheduleAheadTime = 0.1; // schedule 100ms in advance
      while (nextTickTimeRef.current < audioContext.currentTime + scheduleAheadTime) {
        const timeToSchedule = nextTickTimeRef.current;
        const currentScheduledBeat = beatRef.current;

        // Schedule the audio tick
        scheduleTick(currentScheduledBeat, timeToSchedule);

        // Schedule visual flash synchronized with exact audio timing
        const msUntilTick = Math.max(0, (timeToSchedule - audioContext.currentTime) * 1000);
        setTimeout(() => {
          setCurrentBeat(currentScheduledBeat);
        }, msUntilTick);

        // Calculate next tick interval
        const secondsPerBeat = 60.0 / bpm;
        nextTickTimeRef.current += secondsPerBeat;
        beatRef.current = (beatRef.current + 1) % 4; // 4/4 time
      }
    }, 25);
  };

  const stopMetronome = () => {
    setIsPlaying(false);
    setCurrentBeat(-1);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const togglePlay = () => {
    if (isPlaying) {
      stopMetronome();
    } else {
      startMetronome();
    }
  };

  // Adjust tempo in real-time
  const handleBpmChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newBpm = parseInt(e.target.value, 10);
    setBpm(newBpm);
  };

  const adjustBpm = (amount: number) => {
    setBpm((prev) => Math.min(180, Math.max(40, prev + amount)));
  };

  return (
    <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm text-slate-800">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-bold text-slate-800 flex items-center gap-1.5 text-base">
            <Flame className="w-4 h-4 text-sky-500" />
            Rhythmic Speech Pacing
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Synchronize speech syllables to beats (very effective for fluency)
          </p>
        </div>

        <button
          onClick={() => setSoundEnabled(!soundEnabled)}
          className={`p-2 rounded-lg border transition-all ${
            soundEnabled
              ? "bg-sky-50 border-sky-100 text-sky-600 hover:bg-sky-100"
              : "bg-slate-50 border-slate-100 text-slate-400"
          }`}
          title={soundEnabled ? "Mute Metronome" : "Unmute Metronome"}
        >
          {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
        {/* Left Section: Controls and Tempo */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              <button
                onClick={() => adjustBpm(-5)}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-50 border border-slate-100 hover:bg-slate-100 text-xs font-semibold text-slate-600 transition-colors"
              >
                -5
              </button>
              <button
                onClick={() => adjustBpm(-1)}
                className="w-7 h-7 flex items-center justify-center rounded-lg bg-slate-50/50 border border-slate-100 hover:bg-slate-100 text-[10px] text-slate-500 transition-colors"
              >
                -1
              </button>
            </div>

            <div className="text-center">
              <span className="text-3xl font-extrabold tracking-tight font-mono text-sky-500">
                {bpm}
              </span>
              <span className="text-[10px] text-slate-400 block -mt-1 uppercase tracking-widest font-bold">
                BPM (Tempo)
              </span>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => adjustBpm(1)}
                className="w-7 h-7 flex items-center justify-center rounded-lg bg-slate-50/50 border border-slate-100 hover:bg-slate-100 text-[10px] text-slate-500 transition-colors"
              >
                +1
              </button>
              <button
                onClick={() => adjustBpm(5)}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-50 border border-slate-100 hover:bg-slate-100 text-xs font-semibold text-slate-600 transition-colors"
              >
                +5
              </button>
            </div>
          </div>

          <input
            type="range"
            min="40"
            max="180"
            value={bpm}
            onChange={handleBpmChange}
            className="w-full accent-sky-500 bg-slate-100 h-1.5 rounded-lg appearance-none cursor-pointer"
          />

          <button
            onClick={togglePlay}
            className={`w-full py-2.5 rounded-xl flex items-center justify-center gap-2 font-bold text-xs uppercase tracking-wider transition-all ${
              isPlaying
                ? "bg-rose-500 hover:bg-rose-600 text-white shadow-md shadow-rose-200"
                : "bg-sky-500 hover:bg-sky-600 text-white shadow-md shadow-sky-100"
            }`}
          >
            {isPlaying ? (
              <>
                <Square className="w-3.5 h-3.5 fill-white" /> Stop Pacing
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-white" /> Start Pacing
              </>
            )}
          </button>
        </div>

        {/* Right Section: Visual Flashers */}
        <div className="flex flex-col items-center justify-center bg-slate-50/50 rounded-xl p-4 border border-slate-100/80">
          <span className="text-[10px] text-slate-400 font-mono mb-3 tracking-widest uppercase font-bold">
            Pacing Rhythm (4/4)
          </span>

          <div className="flex justify-center gap-3 w-full">
            {[0, 1, 2, 3].map((index) => {
              const isCurrent = currentBeat === index && isPlaying;
              return (
                <div key={index} className="flex flex-col items-center gap-1 w-12">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-75 ${
                      isCurrent
                        ? index === 0
                          ? "bg-sky-500 border-sky-400 text-white scale-110 shadow-md shadow-sky-100"
                          : "bg-emerald-500 border-emerald-400 text-white scale-105 shadow-md shadow-emerald-100"
                        : "bg-white border-slate-100 text-slate-400"
                    }`}
                  >
                    <span
                      className={`text-xs font-mono font-bold ${
                        isCurrent ? "text-white" : "text-slate-400"
                      }`}
                    >
                      {index + 1}
                    </span>
                  </div>
                  <span
                    className={`text-[9px] font-mono tracking-tighter uppercase font-bold ${
                      isCurrent ? "text-slate-700" : "text-slate-400"
                    }`}
                  >
                    {index === 0 ? "Down" : "Up"}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
