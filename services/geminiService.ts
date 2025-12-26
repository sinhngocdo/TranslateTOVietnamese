
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { Language, EditMode, GroundingSource } from "../types";

export class GeminiService {
  private ai: GoogleGenAI;

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  }

  async translate(
    text: string, 
    from: Language, 
    to: Language, 
    mode: EditMode = EditMode.NORMAL
  ): Promise<string> {
    const prompt = `
      Task: Translate and refine the following text.
      Source Language: ${from}
      Target Language: ${to}
      Requested Tone/Style: ${mode}
      
      Instructions:
      1. Translate the text accurately while maintaining the original meaning.
      2. If the mode is not "Normal", adjust the style accordingly.
      3. Return ONLY the translated text without any explanations.
      
      Text to translate:
      "${text}"
    `;

    try {
      const response: GenerateContentResponse = await this.ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      });

      return response.text || "No response from AI.";
    } catch (error) {
      console.error("Gemini Translation Error:", error);
      throw new Error("Translation failed.");
    }
  }

  async translateUrl(
    url: string,
    to: Language,
    mode: EditMode = EditMode.NORMAL
  ): Promise<{ text: string; sources: GroundingSource[] }> {
    const prompt = `
      Task: Access this URL, extract its main content, and translate it to ${to}.
      URL: ${url}
      Requested Tone/Style: ${mode}
      
      Instructions:
      1. Use your search tool to visit the page.
      2. Provide a comprehensive translation of the main content.
      3. Use ${mode} style for the output.
      4. Format the output clearly using Markdown.
      5. Return ONLY the translation.
    `;

    try {
      const response: GenerateContentResponse = await this.ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });

      const text = response.text || "Could not retrieve or translate content from the URL.";
      const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      
      const sources: GroundingSource[] = groundingChunks
        .filter(chunk => chunk.web)
        .map(chunk => ({
          title: chunk.web?.title,
          uri: chunk.web?.uri,
        }));

      return { text, sources };
    } catch (error) {
      console.error("Gemini URL Translation Error:", error);
      throw new Error("Failed to translate the website. Ensure the link is public and accessible.");
    }
  }

  async *translateStream(
    text: string, 
    from: Language, 
    to: Language, 
    mode: EditMode = EditMode.NORMAL
  ) {
    const prompt = `
      Task: Translate the following text.
      Source Language: ${from}
      Target Language: ${to}
      Style: ${mode}
      
      Return ONLY the translation.
      Text: "${text}"
    `;

    const responseStream = await this.ai.models.generateContentStream({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });

    for await (const chunk of responseStream) {
      const c = chunk as GenerateContentResponse;
      yield c.text || "";
    }
  }
}

export const gemini = new GeminiService();
