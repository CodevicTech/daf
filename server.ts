import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

// Standard daily deterministic fallback generator to avoid breaking if the API key is not yet set
import { getFallbackArticles } from "./src/lib/dailyNews.js";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware
  app.use(express.json());

  // Memory cache to avoid querying Gemini API multiple times on the same calendar day
  let cachedNews: any = null;
  let cacheDate: string = "";

  app.get("/api/daily-news", async (req, res) => {
    const today = new Date().toDateString();

    if (cachedNews && cacheDate === today) {
      console.log("[Server] Serving daily news from cache.");
      return res.json(cachedNews);
    }

    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        console.warn("[Server] GEMINI_API_KEY is not defined. Falling back to deterministic daily news.");
        const fallback = getFallbackArticles();
        return res.json({ articles: fallback, source: "fallback" });
      }

      console.log("[Server] Requesting fresh news from Gemini API...");
      const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      // Query Gemini 3.5 Flash for high-quality, readable articles with a robust timeout
      const generatePromise = ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `Generate 4 highly interesting news articles for speech, public speaking, and pacing practice. 
Two must be about cutting-edge Technology breakthroughs, and two must be about Environmental challenges or sustainability advancements. 
Each article must have:
1. A short catchy title.
2. A category (either 'Technology' or 'Environment').
3. A difficulty level ('Easy', 'Medium', or 'Hard').
4. A body text of between 200 and 250 words. The text must be structured in 2-3 readable paragraphs (separated by \n\n) and written with rich vocabulary, smooth vowels, and standard flow suited for reading aloud slowly, pacing, and breathing rhythmically.

Format the output strictly as a JSON array of objects with keys: 'id', 'title', 'category', 'difficulty', 'text'.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                title: { type: Type.STRING },
                category: { type: Type.STRING },
                difficulty: { type: Type.STRING },
                text: { type: Type.STRING },
              },
              required: ["id", "title", "category", "difficulty", "text"],
            }
          }
        },
      });

      // 25-second fallback timeout to prevent client abort issues (client aborts at 30 seconds)
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Gemini API call timed out after 25 seconds")), 25000)
      );

      const response = await Promise.race([generatePromise, timeoutPromise]);

      const text = response.text;
      if (!text) {
        throw new Error("Received empty text content from Gemini.");
      }

      const articles = JSON.parse(text);

      // Validate categories and format for PracticePassage compatibility
      const validatedArticles = articles.map((art: any, index: number) => {
        const category = art.category === "Technology" || art.category === "Environment" ? art.category : "Technology";
        const difficulty = art.difficulty === "Easy" || art.difficulty === "Medium" || art.difficulty === "Hard" ? art.difficulty : "Medium";
        return {
          id: `daily-news-gemini-${index}-${Date.now()}`,
          title: art.title || "Daily News Update",
          category,
          difficulty,
          text: art.text || "",
        };
      });

      cachedNews = { articles: validatedArticles, source: "gemini" };
      cacheDate = today;

      console.log("[Server] Successfully generated and cached news from Gemini.");
      return res.json(cachedNews);
    } catch (error: any) {
      console.log("[Server] Gemini daily news generation hit a rate limit, timeout, or quota limit. Gracefully returning high-quality fallback articles.");
      // Clean fallback so that we never crash the front-end or server
      const fallback = getFallbackArticles();
      return res.json({
        articles: fallback,
        source: "fallback"
      });
    }
  });

  // Vite development middleware vs. static production assets
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("[Server] Mounted Vite development middleware.");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("[Server] Serving static production build from dist/ folder.");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] Running and listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
