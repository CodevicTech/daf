import React, { useEffect, useRef } from "react";

interface AudioVisualizerProps {
  micAnalyser: AnalyserNode | null;
  delayAnalyser: AnalyserNode | null;
  isActive: boolean;
}

export default function AudioVisualizer({
  micAnalyser,
  delayAnalyser,
  isActive,
}: AudioVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Handle resizing to look sharp on high DPI screens
    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    // Audio frequency/waveform buffers
    const bufferLength = micAnalyser ? micAnalyser.frequencyBinCount : 256;
    const micDataArray = new Uint8Array(bufferLength);
    const delayDataArray = new Uint8Array(bufferLength);

    // Subtle shifting angle for passive idle waves
    let idleAngle = 0;

    const draw = () => {
      const width = canvas.width / (window.devicePixelRatio || 1);
      const height = canvas.height / (window.devicePixelRatio || 1);

      // Clear with dark, highly professional background (deep slate)
      ctx.fillStyle = "rgba(15, 23, 42, 0.15)"; // slight trail effect
      ctx.fillRect(0, 0, width, height);

      // Draw subtle grid lines
      ctx.strokeStyle = "rgba(51, 65, 85, 0.1)";
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        const y = (height / 4) * i;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      const centerY = height / 2;

      if (isActive && micAnalyser && delayAnalyser) {
        // Read time-domain data
        micAnalyser.getByteTimeDomainData(micDataArray);
        delayAnalyser.getByteTimeDomainData(delayDataArray);

        // 1. Draw Delayed Feedback Wave (Sky Blue) - drawn first to stay under the microphone input
        ctx.beginPath();
        ctx.strokeStyle = "rgba(14, 165, 233, 0.8)"; // Sky-500
        ctx.lineWidth = 2.5;
        ctx.shadowBlur = 4;
        ctx.shadowColor = "rgba(14, 165, 233, 0.5)";

        let xDelay = 0;
        const sliceWidthDelay = width / bufferLength;

        for (let i = 0; i < bufferLength; i++) {
          const v = delayDataArray[i] / 128.0; // 0.0 to 2.0
          const y = v * centerY;

          if (i === 0) {
            ctx.moveTo(xDelay, y);
          } else {
            ctx.lineTo(xDelay, y);
          }
          xDelay += sliceWidthDelay;
        }
        ctx.stroke();

        // 2. Draw Microphone Input Wave (Emerald Green)
        ctx.beginPath();
        ctx.strokeStyle = "rgba(16, 185, 129, 0.9)"; // Emerald-500
        ctx.lineWidth = 2.5;
        ctx.shadowBlur = 6;
        ctx.shadowColor = "rgba(16, 185, 129, 0.5)";

        let xMic = 0;
        const sliceWidthMic = width / bufferLength;

        for (let i = 0; i < bufferLength; i++) {
          const v = micDataArray[i] / 128.0;
          const y = v * centerY;

          if (i === 0) {
            ctx.moveTo(xMic, y);
          } else {
            ctx.lineTo(xMic, y);
          }
          xMic += sliceWidthMic;
        }
        ctx.stroke();

        // Reset shadow
        ctx.shadowBlur = 0;
      } else {
        // IDLE STATE - Render beautiful overlapping sine waves (simulated speech waves)
        idleAngle += 0.02;

        // Wave 1: Slow, deep background wave (sky blue)
        ctx.beginPath();
        ctx.strokeStyle = "rgba(14, 165, 233, 0.25)";
        ctx.lineWidth = 1.5;
        for (let x = 0; x < width; x++) {
          const sine = Math.sin(x * 0.01 + idleAngle * 0.5) * Math.cos(x * 0.003 + idleAngle * 0.2);
          const y = centerY + sine * 12;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Wave 2: Slightly faster foreground wave (emerald)
        ctx.beginPath();
        ctx.strokeStyle = "rgba(16, 185, 129, 0.25)";
        ctx.lineWidth = 1.5;
        for (let x = 0; x < width; x++) {
          const sine = Math.sin(x * 0.015 - idleAngle) * Math.sin(x * 0.005 + idleAngle * 0.3);
          const y = centerY + sine * 15;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener("resize", resizeCanvas);
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [micAnalyser, delayAnalyser, isActive]);

  return (
    <div className="relative w-full h-32 md:h-40 bg-slate-950 border border-slate-100 rounded-2xl overflow-hidden shadow-inner">
      <canvas ref={canvasRef} className="w-full h-full block" />
      <div className="absolute top-3 left-3 flex flex-wrap gap-2 text-xs font-medium">
        <div className="flex items-center gap-1.5 bg-white/90 backdrop-blur px-2.5 py-1 rounded-full border border-slate-100 text-slate-700 shadow-sm">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          Mic Input
        </div>
        <div className="flex items-center gap-1.5 bg-white/90 backdrop-blur px-2.5 py-1 rounded-full border border-slate-100 text-slate-700 shadow-sm">
          <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse" />
          DAF Output
        </div>
      </div>
      {!isActive && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span className="text-slate-400 text-xs font-mono tracking-widest uppercase bg-white/90 backdrop-blur px-3 py-1 rounded-md border border-slate-100 shadow-sm">
            Audio Engine Inactive
          </span>
        </div>
      )}
    </div>
  );
}
