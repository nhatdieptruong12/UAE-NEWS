import { GoogleGenAI, Type } from "@google/genai";
import { NewsType, NewsItem } from "../types";
import { DEFAULT_BRANDS } from "../constants";

// Initialize the client. 
// NOTE: In a real production app, you might proxy this through a backend to hide the key.
// Per instructions, we use process.env.API_KEY directly.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export interface ExtractedNewsData {
  title: string;
  summary: string;
  brand: string;
  type: NewsType;
  date: string;
  url: string;
}

export const analyzeTextWithGemini = async (text: string): Promise<ExtractedNewsData> => {
  const modelName = 'gemini-2.5-flash';

  const prompt = `
    Analyze the following automotive news text and extract structured data. The output must be in Chinese where appropriate (Title, Summary).
    
    Text: "${text}"

    Requirements:
    1. Title: Create a concise, professional headline in Chinese.
    2. Summary: Summarize the key points in 2-3 sentences in Chinese.
    3. Brand: Identify the primary automotive brand. If not found or generic, use "Other". Best fit from: ${DEFAULT_BRANDS.join(', ')}.
    4. Type: Classify into one of: ${Object.values(NewsType).join(', ')}.
    5. Date: Extract the date in YYYY-MM-DD format. If no date is mentioned, use today's date (${new Date().toISOString().split('T')[0]}).
    6. URL: Extract a relevant URL if present, otherwise return empty string.
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            summary: { type: Type.STRING },
            brand: { type: Type.STRING },
            type: { type: Type.STRING, enum: Object.values(NewsType) },
            date: { type: Type.STRING },
            url: { type: Type.STRING }
          },
          required: ["title", "summary", "brand", "type", "date"],
        },
      },
    });

    if (!response.text) {
      throw new Error("No response from Gemini.");
    }

    const data = JSON.parse(response.text) as ExtractedNewsData;
    return data;

  } catch (error) {
    console.error("Gemini Analysis Failed:", error);
    throw error;
  }
};