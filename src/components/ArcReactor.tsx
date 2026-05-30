import { useEffect, useRef, useState } from "react";

interface ArcReactorProps {
  isProcessing: boolean;
  isListening: boolean;
  audioAnalyser?: AnalyserNode | null;
}

export default function ArcReactor({ isProcessing, isListening, audioAnalyser }: ArcReactorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rotationRef = useRef(0);
  const pulseRef = useRef(1);
  const pulseDir = useRef(1);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;

    const handleResize = () => {
      const container = containerRef.current;
      if (!container) return;
      
      const rect = container.getBoundingClientRect();
      const size = Math.min(rect.width, rect.height, 400);
      
      canvas.width = size * window.devicePixelRatio;
      canvas.height = size * window.devicePixelRatio;
      canvas.style.width = `${size}px`;
      canvas.style.height = `${size}px`;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };

    // Use ResizeObserver for accurate sizing
    const observer = new ResizeObserver(() => {
      handleResize();
    });
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }
    handleResize();

    // Sound array buffer
    let dataArray = new Uint8Array(0);
    if (audioAnalyser) {
      dataArray = new Uint8Array(audioAnalyser.frequencyBinCount);
    }

    const draw = () => {
      if (!canvas || !ctx) return;
      const width = canvas.width / window.devicePixelRatio;
      const height = canvas.height / window.devicePixelRatio;
      const centerX = width / 2;
      const centerY = height / 2;
      const maxRadius = Math.min(width, height) * 0.45;

      ctx.clearRect(0, 0, width, height);

      // Fetch audio data if available
      let audioValue = 0;
      if (audioAnalyser && isListening) {
        audioAnalyser.getByteFrequencyData(dataArray);
        const sum = dataArray.reduce((acc, val) => acc + val, 0);
        audioValue = sum / (dataArray.length || 1); // average volume factor
      }

      // Update rotation speed
      let speed = isProcessing ? 0.04 : 0.008;
      if (isListening) {
        speed = 0.01 + (audioValue / 255) * 0.05;
      }
      rotationRef.current += speed;

      // Update idle pulse animation
      const basePulseSpeed = isProcessing ? 0.08 : 0.015;
      pulseRef.current += basePulseSpeed * pulseDir.current;
      if (pulseRef.current > 1.1) pulseDir.current = -1;
      if (pulseRef.current < 0.9) pulseDir.current = 1;

      const dynamicScale = pulseRef.current + (isListening ? (audioValue / 150) : 0);

      // Outer rings and hud decorations
      ctx.save();
      ctx.translate(centerX, centerY);

      // Neon cyber glow setup
      ctx.shadowBlur = 18;
      ctx.shadowColor = "rgba(0, 240, 255, 0.6)";

      // 1. Futuristic Outer Grid Dial
      ctx.beginPath();
      ctx.arc(0, 0, maxRadius * 0.95, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(0, 240, 255, 0.08)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Outer dashed circle ring
      ctx.save();
      ctx.rotate(-rotationRef.current * 0.3);
      ctx.beginPath();
      ctx.arc(0, 0, maxRadius * 0.88, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(0, 240, 255, 0.25)";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 12, 10, 8]);
      ctx.stroke();
      ctx.restore();

      // 2. Main Gear Core (Rippling wedges)
      ctx.save();
      ctx.rotate(rotationRef.current);
      const parts = 12;
      const outerR = maxRadius * 0.72 * dynamicScale;
      const innerR = maxRadius * 0.52 * dynamicScale;

      for (let i = 0; i < parts; i++) {
        const angleStart = (i * Math.PI * 2) / parts + 0.05;
        const angleEnd = ((i + 1) * Math.PI * 2) / parts - 0.05;

        ctx.beginPath();
        ctx.arc(0, 0, outerR, angleStart, angleEnd);
        ctx.arc(0, 0, innerR, angleEnd, angleStart, true);
        ctx.closePath();

        // High intensity if processing status
        let gradient = ctx.createRadialGradient(0, 0, innerR, 0, 0, outerR);
        if (isProcessing) {
          gradient.addColorStop(0, "rgba(0, 150, 255, 0.4)");
          gradient.addColorStop(1, "rgba(0, 240, 255, 0.8)");
        } else if (isListening) {
          // Dynamic gradient based on voice pitch
          const hue = 180 + (audioValue / 255) * 60;
          gradient.addColorStop(0, `hsla(${hue}, 100%, 50%, 0.2)`);
          gradient.addColorStop(1, `hsla(${hue}, 100%, 65%, 0.7)`);
        } else {
          gradient.addColorStop(0, "rgba(0, 100, 255, 0.2)");
          gradient.addColorStop(1, "rgba(0, 240, 255, 0.5)");
        }

        ctx.fillStyle = gradient;
        ctx.fill();

        // Edge stroke
        ctx.strokeStyle = isProcessing ? "rgba(255, 255, 255, 0.7)" : "rgba(0, 240, 255, 0.5)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.restore();

      // 3. Middle Counter-Rotating Gear
      ctx.save();
      ctx.rotate(-rotationRef.current * 1.5);
      ctx.beginPath();
      ctx.arc(0, 0, maxRadius * 0.45 * dynamicScale, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(0, 240, 255, 0.6)";
      ctx.lineWidth = 3;
      ctx.setLineDash([15, 25, 40, 30]);
      ctx.stroke();
      ctx.restore();

      // 4. Center Concentric Orb Core
      ctx.beginPath();
      const coreRadius = maxRadius * 0.25 * (1 + (isListening ? (audioValue / 200) : 0));
      ctx.arc(0, 0, coreRadius, 0, Math.PI * 2);
      let coreGlow = ctx.createRadialGradient(0, 0, 0, 0, 0, coreRadius || 1);
      
      if (isProcessing) {
        coreGlow.addColorStop(0, "rgba(255, 255, 255, 1)");
        coreGlow.addColorStop(0.3, "rgba(0, 240, 255, 0.8)");
        coreGlow.addColorStop(1, "rgba(0, 100, 255, 0.1)");
        ctx.shadowColor = "rgba(255, 255, 255, 0.8)";
      } else {
        coreGlow.addColorStop(0, "rgba(240, 253, 255, 0.95)");
        coreGlow.addColorStop(0.4, "rgba(0, 220, 255, 0.6)");
        coreGlow.addColorStop(1, "rgba(0, 80, 255, 0)");
        ctx.shadowColor = "rgba(0, 240, 255, 0.8)";
      }
      ctx.fillStyle = coreGlow;
      ctx.fill();

      // Center crosshair / diagnostic target markings
      ctx.strokeStyle = "rgba(0, 240, 255, 0.4)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      // small tick marks
      ctx.moveTo(-coreRadius * 0.5, 0); ctx.lineTo(coreRadius * 0.5, 0);
      ctx.moveTo(0, -coreRadius * 0.5); ctx.lineTo(0, coreRadius * 0.5);
      ctx.stroke();

      ctx.restore();

      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animationFrameId);
      observer.disconnect();
    };
  }, [isProcessing, isListening, audioAnalyser]);

  return (
    <div 
      ref={containerRef} 
      className="w-full aspect-square max-w-[320px] mx-auto flex items-center justify-center relative select-none"
      id="arc-reactor-container"
    >
      <canvas 
        ref={canvasRef} 
        className="block drop-shadow-[0_0_20px_rgba(14,165,233,0.3)]"
        id="arc-reactor-canvas"
      />
      {/* Absolute decorative visual details around reactor matching Geometric Balance */}
      <div className="absolute inset-0 border border-cyan-500/10 rounded-full scale-[1.05] pointer-events-none" />
      <div className="absolute inset-0 border border-dashed border-cyan-500/25 rounded-full scale-[1.12] pointer-events-none" />
    </div>
  );
}
