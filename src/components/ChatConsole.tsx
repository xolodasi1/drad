import React, { useState, useRef, useEffect } from "react";
import { Send, Mic, MicOff, Volume2, Sparkles, AlertCircle, RefreshCw } from "lucide-react";
import { Message, CommandPreset } from "../types";

interface ChatConsoleProps {
  messages: Message[];
  isProcessing: boolean;
  onSendMessage: (text: string) => void;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  isListening: boolean;
  onToggleListen: () => void;
  speechError: string | null;
  hasKey: boolean;
}

const COMMAND_PRESETS: CommandPreset[] = [
  {
    id: "diag",
    label: "Диагностика",
    prompt: "Распиши полный статус систем оборонительного костюма Марк-85 и состояние питающего дугового реактора.",
    icon: "Shield",
    description: "Полная проверка Марк-85"
  },
  {
    id: "fusion",
    label: "Ядерный синтез",
    prompt: "Предложи теоретическую модель стабильного удержания новой молекулярной структуры для термоядерных двигателей.",
    icon: "Atom",
    description: "Разработка молекулярной структуры"
  },
  {
    id: "joke",
    label: "Остроумная беседа",
    prompt: "Оцени уровень моего ума по сравнению с Тони Старком и сделай тонкое замечание по поводу моего расписания.",
    icon: "Smile",
    description: "Фирменный британский юмор"
  },
  {
    id: "code",
    label: "Чистый Алгоритм",
    prompt: "Напиши оптимальный асинхронный алгоритм на React+TypeScript для отслеживания пространственных координат сжатия волновых полей.",
    icon: "Code",
    description: "Научный код"
  }
];

export default function ChatConsole({
  messages,
  isProcessing,
  onSendMessage,
  voiceEnabled,
  onToggleVoice,
  isListening,
  onToggleListen,
  speechError,
  hasKey
}: ChatConsoleProps) {
  const [input, setInput] = useState("");
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isProcessing]);

  // Clean speech synthesis helper: extracts plain text from markdown
  const cleanTextForSpeech = (rawText: string): string => {
    let clean = rawText;
    clean = clean.replace(/```[\s\S]*?```/g, " [Код пропущен для озвучивания] ");
    clean = clean.replace(/`([^`]+)`/g, "$1");
    clean = clean.replace(/[#*_-]/g, "");
    if (clean.length > 500) {
      clean = clean.slice(0, 480) + "... и так далее, Сэр.";
    }
    return clean;
  };

  // Convert response text to voice on message load
  useEffect(() => {
    if (!voiceEnabled || messages.length === 0) return;
    const lastMessage = messages[messages.length - 1];
    
    if (lastMessage.role === "assistant" && !lastMessage.isGenerating && lastMessage.text) {
      // Cancel any ongoing speaking
      window.speechSynthesis?.cancel();
      
      const cleanText = cleanTextForSpeech(lastMessage.text);
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = "ru-RU";
      
      // Setup rates for a calm, professional butler voice
      utterance.pitch = 0.95; 
      utterance.rate = 1.05;  
      
      window.speechSynthesis?.speak(utterance);
    }
  }, [messages, voiceEnabled]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isProcessing) return;
    onSendMessage(input.trim());
    setInput("");
  };

  return (
    <div className="flex flex-col h-full bg-[#020617] border border-[#1e293b] rounded-sm overflow-hidden relative animate-fade-in" id="chat-console">
      
      {/* Alert if API Key is missing */}
      {!hasKey && (
        <div className="bg-amber-500/5 border-b border-[#1e293b] text-amber-400 p-3 text-xs flex items-center gap-2 font-mono">
          <AlertCircle className="w-4 h-4 flex-shrink-0 animate-bounce" />
          <span>
            <strong>СТАТУС ПОДПИСИ:</strong> Ключ <code>GEMINI_API_KEY</code> не настроен. Активируйте консоль Secrets во вкладке настроек.
          </span>
        </div>
      )}

      {/* Messages viewport */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
            <div className="p-3.5 bg-cyan-500/5 rounded-none border border-cyan-500/20">
              <Sparkles className="w-5 h-5 text-cyan-400" />
            </div>
            <h4 className="font-mono text-xs uppercase tracking-[0.2em] text-white">
              J.A.R.V.I.S. Uplink Established
            </h4>
            <p className="text-[11px] text-slate-500 max-w-sm leading-relaxed font-mono uppercase">
              // READY FOR PROTOCOL DIRECTIVES. SECURE COMM-LINE 100% ONLINE.
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start animate-fade-in"}`}
            >
              <div className="flex items-center gap-1.5 mb-1 font-mono text-[9px] uppercase tracking-wider text-slate-500 select-none">
                <span>{msg.role === "user" ? "USER" : "J.A.R.V.I.S."}</span>
                <span>•</span>
                <span>
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <div
                className={`max-w-[85%] rounded-sm p-3.5 text-xs sm:text-sm leading-relaxed border ${
                  msg.role === "user"
                    ? "bg-[#0ea5e9]/5 text-slate-100 border-[#1e293b]"
                    : "bg-[#0a101e]/65 text-slate-300 border-[#1e293b] font-sans"
                }`}
              >
                <div className="whitespace-pre-wrap break-words prose prose-invert max-w-none text-xs sm:text-sm">
                  {msg.text}
                </div>
              </div>
            </div>
          ))
        )}

        {isProcessing && (
          <div className="flex flex-col items-start animate-pulse">
            <div className="flex items-center gap-1.5 mb-1 font-mono text-[9px] uppercase text-slate-500">
              <span>J.A.R.V.I.S.</span>
              <span>•</span>
              <span className="text-cyan-400 tracking-widest animate-pulse">COMPUTING</span>
            </div>
            <div className="bg-[#0a101e]/40 rounded-sm p-4 text-xs font-mono text-cyan-400/80 border border-[#1e293b] flex items-center gap-2">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-cyan-400" />
              Analyzing core processor response vectors...
            </div>
          </div>
        )}

        {speechError && (
          <div className="bg-red-500/5 border border-red-500/20 text-red-400 p-2.5 rounded-sm text-[11px] font-mono">
            {speechError}
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Preset Command Macros Area conforming to Geometric Balance card grid */}
      <div className="p-3 border-t border-[#1e293b] bg-[#0a101e]/40">
        <span className="block font-mono text-[9px] text-slate-500 uppercase tracking-widest mb-2 select-none">
          Active Directives Grid:
        </span>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-1.5">
          {COMMAND_PRESETS.map((cmd) => (
            <button
              key={cmd.id}
              onClick={() => {
                if (isProcessing) return;
                setInput(cmd.prompt);
                onSendMessage(cmd.prompt);
              }}
              disabled={isProcessing}
              className="flex flex-col items-start text-left p-2.5 rounded-sm bg-slate-950/20 border border-[#1e293b] transition-all duration-200 hover:border-cyan-500/40 hover:bg-cyan-500/5 disabled:opacity-50 select-none group w-full cursor-pointer"
            >
              <span className="text-[10px] font-mono uppercase font-bold text-cyan-400 group-hover:text-cyan-300 transition-colors">
                {cmd.label}
              </span>
              <span className="text-[9px] text-slate-500 truncate w-full mt-0.5">
                {cmd.description}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Core Input Bar conforming to Geometric Balance footer elements */}
      <form onSubmit={handleFormSubmit} className="p-4 bg-[#0a101e] border-t border-[#1e293b] flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleListen}
          className={`p-3 rounded-sm transition-all duration-200 flex items-center justify-center cursor-pointer ${
            isListening 
              ? "bg-red-500/15 border border-red-500/30 text-red-400 animate-pulse" 
              : "bg-[#020617] border border-[#1e293b] hover:border-cyan-500/50 text-slate-400 hover:text-cyan-400"
          }`}
          title={isListening ? "Mute Record" : "Vocal Stream Input"}
        >
          {isListening ? <MicOff className="w-4.5 h-4.5" /> : <Mic className="w-4.5 h-4.5" />}
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={isListening ? "Listening transcript vectors..." : "Enter neural command for J.A.R.V.I.S. core..."}
          disabled={isProcessing || isListening}
          className="flex-1 bg-[#020617] border border-[#1e293b] rounded-sm px-4 py-3 text-xs sm:text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-500/60 focus:ring-1 focus:ring-cyan-500/20 transition-all disabled:opacity-60"
        />

        <button
          type="submit"
          disabled={!input.trim() || isProcessing}
          className="p-3 bg-cyan-500/10 border border-cyan-500/30 hover:border-cyan-500/60 text-cyan-400 rounded-sm hover:bg-cyan-500/25 transition-all duration-200 disabled:opacity-40 flex items-center justify-center cursor-pointer"
        >
          <Send className="w-4.5 h-4.5" />
        </button>
      </form>
    </div>
  );
}
