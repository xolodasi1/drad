export interface Message {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: Date;
  isGenerating?: boolean;
}

export interface CommandPreset {
  id: string;
  label: string;
  prompt: string;
  icon: string;
  description: string;
}

export interface DiagnosticItem {
  id: string;
  label: string;
  value: string;
  status: "nominal" | "warning" | "alert";
  progress?: number; // 0 to 100 percentage
}
