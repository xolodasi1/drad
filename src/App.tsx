import { useState, useEffect, useRef } from "react";
import ArcReactor from "./components/ArcReactor";
import ChatConsole from "./components/ChatConsole";
import Diagnostics from "./components/Diagnostics";
import { Message } from "./types";
import { Sparkles, Terminal, Info, ShieldAlert } from "lucide-react";

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [audioAnalyser, setAudioAnalyser] = useState<AnalyserNode | null>(null);
  const [hasKey, setHasKey] = useState(true);
  const [speechError, setSpeechError] = useState<string | null>(null);

  const recRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  const [timeStr, setTimeStr] = useState("");

  const stopListening = () => {
    setIsListening(false);
    if (recRef.current) {
      try {
        recRef.current.stop();
      } catch (e) {}
      recRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    setAudioAnalyser(null);
  };

  const toggleSpeechRecognition = async () => {
    if (isListening) {
      stopListening();
      return;
    }

    setSpeechError(null);
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      setSpeechError("Распознавание речи не поддерживается данным браузером.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      audioContextRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      setAudioAnalyser(analyser);

      const recognition = new SpeechRecognition();
      recognition.lang = "ru-RU";
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: any) => {
        const textResult = event.results[0][0].transcript;
        if (textResult) {
          handleSendMessage(textResult);
        }
      };

      recognition.onerror = (event: any) => {
        console.error("Speech Recognition Error:", event);
        setSpeechError("Срыв аудиосигнала. Попробуйте еще раз.");
        stopListening();
      };

      recognition.onend = () => {
        stopListening();
      };

      recRef.current = recognition;
      recognition.start();

    } catch (err) {
      console.error("Audio Access Denied:", err);
      setSpeechError("Доступ к микрофону заблокирован или отсутствует.");
      stopListening();
    }
  };

  // Clean-up on unmount
  useEffect(() => {
    return () => {
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(track => track.stop());
      }
      if (audioContextRef.current) {
        audioContextRef.current.close().catch(() => {});
      }
    };
  }, []);

  // Clock synchronizer matching Geometric Balance
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Check key on mount session status
  useEffect(() => {
    fetch("/api/status")
      .then((res) => {
        if (!res.ok) throw new Error("System status endpoint returned " + res.status);
        const contentType = res.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          return res.json();
        }
        throw new Error("Invalid response format");
      })
      .then((data) => {
        setHasKey(data.hasKey);
      })
      .catch((err) => {
        console.error("Error reading system endpoint status:", err);
        setHasKey(false);
      });
  }, []);

  const handleSendMessage = async (text: string) => {
    if (!text.trim() || isProcessing) return;

    // 1. Add User Message
    const userMessage: Message = {
      id: `user_${Date.now()}`,
      role: "user",
      text: text,
      timestamp: new Date()
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsProcessing(true);

    try {
      // 2. Fetch response from server-side endpoint
      // We pass the user's latest query alongside conversation context
      const chatResponse = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: text,
          history: messages.slice(-10) // Send the last 10 messages for continuous conversational memory
        })
      });

      if (!chatResponse.ok) {
        let errMessage = "Neural system transmission loss.";
        const contentType = chatResponse.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const errData = await chatResponse.json();
          errMessage = errData.error || errMessage;
        } else {
          const rawText = await chatResponse.text();
          errMessage = rawText.slice(0, 120) || errMessage;
        }
        throw new Error(errMessage);
      }

      const contentType = chatResponse.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        throw new Error("Invalid non-JSON response from server.");
      }

      const data = await chatResponse.json();

      // 3. Add Jarvis Response
      const jarvisMessage: Message = {
        id: `jarvis_${Date.now()}`,
        role: "assistant",
        text: data.text,
        timestamp: new Date()
      };

      setMessages((prev) => [...prev, jarvisMessage]);
    } catch (error: any) {
      console.error("Transmission error:", error);
      
      const errorMessage: Message = {
        id: `err_${Date.now()}`,
        role: "assistant",
        text: `Прошу прощения, Сэр. Возник сбой в квантовом ядре обработки данных: ${error.message || "потери нейронной связи"}. Проверьте состояние параметров в консоли Secrets.`,
        timestamp: new Date()
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-300 font-sans flex flex-col selection:bg-cyan-500/30 selection:text-white relative overflow-hidden border-4 border-[#1e293b]" id="jarvis-app">
      
      {/* Top Header - Glass Sci-fi Nav conforming to Geometric Balance */}
      <header className="h-16 border-b border-[#1e293b] flex items-center justify-between px-6 sm:px-8 bg-[#0a101e] z-10 relative" id="header">
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 bg-cyan-500 rounded-full shadow-[0_0_10px_#0ea5e9]"></div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-mono text-xs font-bold tracking-[0.2em] text-cyan-400 uppercase">
                J.A.R.V.I.S. Core v4.2.0
              </h1>
              <span className="text-[9px] px-1.5 py-0.5 rounded-sm font-mono bg-cyan-950 text-cyan-400 border border-cyan-500/20 uppercase tracking-wider">
                MARK-LXXXV
              </span>
            </div>
          </div>
        </div>

        {/* Dynamic Clocks in middle of layout */}
        <div className="absolute left-1/2 -translate-x-1/2 text-center hidden md:block">
          <div className="text-xl font-light tracking-widest text-white font-mono">{timeStr || "22:48:05"}</div>
          <div className="text-[9px] uppercase tracking-widest text-slate-500 font-mono">System Time / UTC Format</div>
        </div>

        {/* Global info controls / Geographics */}
        <div className="flex gap-4 sm:gap-6 text-right items-center text-xs font-mono">
          <div className="flex flex-col text-right">
            <span className="text-[9px] text-slate-500 uppercase tracking-widest">Location</span>
            <span className="text-xs font-medium uppercase text-slate-300">Malibu, CA</span>
          </div>
          <div className="flex flex-col text-right">
            <span className="text-[9px] text-slate-500 uppercase tracking-widest">Weather</span>
            <span className="text-xs font-medium uppercase text-cyan-400">Clear / 18°C</span>
          </div>
        </div>
      </header>

      {/* Main Grid Content - Styled with gap-1 p-1 bg-[#1e293b] for perfect flat grid outlines */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-1 p-1 bg-[#1e293b] z-10 relative overflow-hidden" id="main-frame">
        {/* Left column: Arc Reactor Hologram & Diagnostics System */}
        <section className="lg:col-span-5 bg-[#020617] p-6 flex flex-col gap-6 overflow-y-auto" id="dashboard-left">
          {/* Holographic Panel - Clickable to activate microphone */}
          <div 
            onClick={toggleSpeechRecognition}
            className={`bg-slate-900/10 border ${
              isListening ? "border-cyan-500 shadow-[0_0_15px_rgba(14,165,233,0.15)]" : "border-[#1e293b]"
            } rounded-sm p-6 flex flex-col items-center justify-center relative overflow-hidden h-fit cursor-pointer transition-all duration-300 hover:border-cyan-500/50 group`} 
            id="reactor-hud-card"
            title="Нажмите на Реактор, чтобы сказать команду"
          >
            {/* Ambient sci-fi accents */}
            <div className="absolute top-3 left-4 text-[9px] font-mono text-slate-500 uppercase tracking-widest group-hover:text-cyan-400 transition-colors">
              {isListening ? "● MIC LIVE STREAM" : "Core Interface"}
            </div>
            <div className="absolute top-3 right-4 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse" />
              <span className="text-[9px] font-mono border border-[#1e293b] px-1.5 py-0.5 rounded-sm text-slate-500">
                ACTIVE
              </span>
            </div>

            {/* Canvas Core Reactor Animation */}
            <ArcReactor 
              isProcessing={isProcessing} 
              isListening={isListening} 
              audioAnalyser={audioAnalyser} 
            />

            {/* Futuristic mic activation trigger hover state */}
            <div className="mt-4 text-center select-none w-full">
              <p className="font-mono text-xs uppercase tracking-widest text-cyan-400 mb-1 font-bold flex items-center justify-center gap-1.5">
                {isProcessing ? "PROCESSING DATA" : isListening ? "LISTENING (CLICK TO STOP)" : "CLICK REACTOR TO SPEAK"}
              </p>
              <p className="text-[10px] text-slate-400 max-w-[280px] mx-auto">
                {isProcessing 
                  ? "Distributed processor cluster is computing vocal wave coordinates." 
                  : isListening 
                    ? "Interactive visual frequency modular system is recording signal."
                    : "Нажмите прямо здесь, чтобы отдать голосовую команду J.A.R.V.I.S. со встроенной STT."
                }
              </p>

              {/* Graphical equalizer bars representing voice input */}
              {isListening && (
                <div className="flex items-center justify-center gap-1 mt-3 h-5">
                  <span className="w-1 bg-cyan-400 h-2 rounded-sm animate-pulse" style={{ animationDelay: '0.1s' }} />
                  <span className="w-1 bg-cyan-400 h-4 rounded-sm animate-pulse" style={{ animationDelay: '0.2s' }} />
                  <span className="w-1 bg-cyan-400 h-5 rounded-sm animate-pulse" style={{ animationDelay: '0s' }} />
                  <span className="w-1 bg-cyan-400 h-3 rounded-sm animate-pulse" style={{ animationDelay: '0.4s' }} />
                  <span className="w-1 bg-cyan-400 h-1.5 rounded-sm animate-pulse" style={{ animationDelay: '0.3s' }} />
                </div>
              )}
            </div>
          </div>

          {/* Diagnostic Stats panel */}
          <Diagnostics 
            systemState={isProcessing ? "processing" : isListening ? "listening" : "nominal"} 
            voiceEnabled={voiceEnabled} 
            onToggleVoice={() => setVoiceEnabled(!voiceEnabled)} 
          />
        </section>

        {/* Right column: Main Interactive Cyber Command Chat Console */}
        <section className="lg:col-span-7 bg-[#020617] p-1 flex flex-col overflow-hidden" id="dashboard-right">
          <ChatConsole 
            messages={messages}
            isProcessing={isProcessing}
            onSendMessage={handleSendMessage}
            voiceEnabled={voiceEnabled}
            onToggleVoice={() => setVoiceEnabled(!voiceEnabled)}
            isListening={isListening}
            onToggleListen={toggleSpeechRecognition}
            speechError={speechError}
            hasKey={hasKey}
          />
        </section>
      </main>

      {/* Footer system details - conforming to Geometric Balance */}
      <footer className="h-16 border-t border-[#1e293b] bg-[#0a101e] flex items-center px-6 sm:px-8 justify-between text-[11px] text-slate-500 font-mono z-10 relative">
        <span className="uppercase tracking-wider">J.A.R.V.I.S. Core • All Systems Nominal</span>
        <div className="flex gap-4 items-center">
          <span className="text-[9px] uppercase text-slate-500">Network Integrity</span>
          <span className="text-[11px] text-teal-400 font-bold uppercase tracking-widest">STABLE</span>
          <div className="w-5 h-5 rounded-full border border-cyan-500/30 flex items-center justify-center">
            <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full shadow-[0_0_8px_#0ea5e9]"></div>
          </div>
        </div>
      </footer>
    </div>
  );
}
