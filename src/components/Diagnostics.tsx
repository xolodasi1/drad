import { useEffect, useState } from "react";
import { Cpu, Eye, ShieldAlert, Zap, Radio, Volume2 } from "lucide-react";
import { DiagnosticItem } from "../types";

interface DiagnosticsProps {
  systemState: "nominal" | "processing" | "listening" | "offline";
  voiceEnabled: boolean;
  onToggleVoice: () => void;
}

export default function Diagnostics({ systemState, voiceEnabled, onToggleVoice }: DiagnosticsProps) {
  const [items, setItems] = useState<DiagnosticItem[]>([
    { id: "core_power", label: "Энергоблок Реактора", value: "100%", status: "nominal", progress: 100 },
    { id: "matrix", label: "Нейросеть (Gemini 3.5)", value: "Стабильно", status: "nominal", progress: 99 },
    { id: "vocal_mod", label: "Речевой Модуль (TTS)", value: "Активен", status: "nominal", progress: 90 },
    { id: "encryption", label: "Протоколы Безопасности", value: "Активны", status: "nominal", progress: 100 },
    { id: "thermal_sens", label: "Температурный Сектор", value: "32°C", status: "nominal", progress: 40 },
    { id: "uplink", label: "Спутниковый Канал", value: "Гигабит", status: "nominal", progress: 95 }
  ]);

  // Simulate subtle real-time updates in diagnostics to make the console feel alive!
  useEffect(() => {
    const interval = setInterval(() => {
      setItems(prev => prev.map(item => {
        if (item.id === "core_power") {
          const power = Math.max(95, Math.min(100, 100 - (systemState === "processing" ? 2 : 0) - (systemState === "listening" ? 1 : 0) + (Math.random() > 0.7 ? 1 : -1)));
          return { ...item, value: `${power}%`, progress: power };
        }
        if (item.id === "thermal_sens") {
          const baseTemp = systemState === "processing" ? 42 : 31;
          const temp = Math.round(baseTemp + Math.sin(Date.now() / 10000) * 2 + Math.random());
          return { ...item, value: `${temp}°C`, progress: Math.round((temp / 80) * 100) };
        }
        if (item.id === "uplink") {
          const strength = Math.max(90, Math.min(100, 95 + Math.round(Math.random() * 5 - 2)));
          return { ...item, value: `${strength}%`, progress: strength };
        }
        return item;
      }));
    }, 3000);

    return () => clearInterval(interval);
  }, [systemState]);

  const getStatusColor = (status: "nominal" | "warning" | "alert") => {
    switch (status) {
      case "nominal": return "text-[#00f0ff] bg-[#00f0ff]/10 border-[#00f0ff]/30";
      case "warning": return "text-amber-400 bg-amber-400/10 border-amber-400/20";
      case "alert": return "text-red-500 bg-red-500/10 border-red-500/20";
    }
  };

  const getIcon = (id: string) => {
    const classStyle = "w-4 h-4";
    switch (id) {
      case "core_power": return <Zap className={`${classStyle} text-amber-400`} />;
      case "matrix": return <Cpu className={`${classStyle} text-[#00f0ff]`} />;
      case "vocal_mod": return <Volume2 className={`${classStyle} text-emerald-400`} />;
      case "encryption": return <ShieldAlert className={`${classStyle} text-blue-500`} />;
      case "thermal_sens": return <Eye className={`${classStyle} text-orange-400`} />;
      case "uplink": return <Radio className={`${classStyle} text-sky-400`} />;
      default: return <Cpu className={classStyle} />;
    }
  };

  return (
    <div className="bg-[#020617] border border-[#1e293b] rounded-sm p-5 relative overflow-hidden" id="diagnostics-panel">
      {/* HUD sharp visual notches */}
      <span className="absolute top-0 left-0 w-2 h-0.5 bg-cyan-500"></span>
      <span className="absolute top-0 left-0 w-0.5 h-2 bg-cyan-500"></span>
      <span className="absolute top-0 right-0 w-2 h-0.5 bg-cyan-500"></span>
      <span className="absolute top-0 right-0 w-0.5 h-2 bg-cyan-500"></span>

      <div className="flex items-center justify-between mb-4 border-b border-[#1e293b] pb-3">
        <h3 className="font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-cyan-500 flex items-center gap-2">
          <span className="w-2.5 h-2.5 bg-cyan-500 rounded-full shadow-[0_0_8px_#0ea5e9]" />
          System Vitals
        </h3>
        <button
          onClick={onToggleVoice}
          className={`px-3 py-1 text-[9px] font-mono tracking-widest rounded-sm border transition-all duration-200 flex items-center gap-1.5 ${
            voiceEnabled 
              ? "bg-cyan-500/10 text-cyan-400 border-cyan-500/30" 
              : "bg-slate-950/60 text-slate-500 border-slate-800"
          }`}
          id="toggle-voice-btn"
          title={voiceEnabled ? "Mute Voice Speech" : "Enable Voice Speech"}
        >
          <Volume2 className="w-3 h-3 text-cyan-400" />
          {voiceEnabled ? "VOICE: ACTIVE" : "VOICE: MUTED"}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {items.map((item) => (
          <div key={item.id} className="bg-slate-950/20 border border-[#1e293b] rounded-sm p-3 transition-colors duration-200 hover:bg-slate-950/40">
            <div className="flex justify-between text-[10px] uppercase mb-1">
              <span className="text-slate-400 font-mono flex items-center gap-1.5">
                {getIcon(item.id)}
                {item.label}
              </span>
              <span className="text-cyan-400 font-mono font-medium">{item.value}</span>
            </div>
            {/* HUD Status micro bar conforming to Geometric Balance */}
            {item.progress !== undefined && (
              <div className="w-full h-1 bg-slate-800 overflow-hidden">
                <div 
                  className={`h-full transition-all duration-1000 ${
                    item.id === "thermal_sens" ? "bg-orange-500" : "bg-cyan-500"
                  }`}
                  style={{ width: `${item.progress}%` }}
                />
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Embedded passive notice from theme */}
      <div className="mt-4 p-4 border border-cyan-500/10 bg-cyan-500/5 rounded-sm">
        <div className="text-[9px] text-cyan-500 mb-1.5 uppercase tracking-widest font-bold font-mono">Security Protocol</div>
        <div className="text-[10.5px] font-sans text-slate-400 leading-relaxed">
          All perimeters are secure. Sentinel network drones in standby core link. Energy levels steady.
        </div>
      </div>
    </div>
  );
}
