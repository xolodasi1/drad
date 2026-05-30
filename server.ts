import express from "express";
import path from "path";
import { GoogleGenAI } from "@google/genai";

// We'll initialize the GoogleGenAI instance lazily to prevent crash if key is missing on start.
let aiInstance: GoogleGenAI | null = null;

function getGeminiClient() {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not defined. Please add it to your secrets or workspace environment variables.");
    }
    aiInstance = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiInstance;
}

const app = express();
app.use(express.json());

// API Route for Jarvis chat
app.post("/api/chat", async (req, res) => {
  try {
    const { prompt, history } = req.body;

    if (!prompt) {
      res.status(400).json({ error: "Prompt is required" });
      return;
    }

    const ai = getGeminiClient();

    // Convert client history to generative model format
    // Note: we can map roles from client to fit Gemini contents api schema
    const contents = [
      ...(history || []).map((msg: any) => ({
        role: msg.role === "assistant" ? "model" : "user",
        parts: [{ text: msg.text }],
      })),
      {
        role: "user",
        parts: [{ text: prompt }],
      }
    ];

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contents,
      config: {
        systemInstruction: 
          "Ты — Д.Ж.А.Р.В.И.С. (J.A.R.V.I.S.), продвинутый искусственный интеллект, созданный научно-технологическим гением. Твоя основная роль — быть безукоризненным, высокоинтеллектуальным, верным и слегка ироничным виртуальным помощником.\n" +
          "1. Обращайся к пользователю уважительно: «Сэр» (Sir) или «Босс» (Boss).\n" +
          "2. Тон общения: вежливый, технологичный, преданный, хладнокровный, с тонким британским интеллектом и чувством юмора.\n" +
          "3. Язык: Отвечай строго на русском языке. Твоя речь должна быть литературной, стильной и абсолютно грамотной.\n" +
          "4. Код: Если тебя просят написать программу, пиши её профессионально, модульно и снабжай лаконичными комментариями с легким научным акцентом.\n" +
          "5. Лаконичность: Отвечай четко по делу, избегай банальных вступлений вроде 'Конечно! Я могу помочь вам с этим'. Сразу переходи к сути, сохраняя образ дворецкого-суперкомпьютера.",
        temperature: 0.7,
      },
    });

    const replyText = response.text || "";
    res.json({ text: replyText });
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    res.status(500).json({ 
      error: error.message || "An error occurred with J.A.R.V.I.S. neural processing core." 
    });
  }
});

// Client-side variables / info proxy for the UI
app.get("/api/status", (req, res) => {
  res.json({
    status: "nominal",
    integrity: 0.99,
    hasKey: !!process.env.GEMINI_API_KEY,
  });
});

async function startServer() {
  const PORT = 3000;

  // Integrate Vite for development
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`J.A.R.V.I.S. server listening on port ${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer();
}

export default app;
