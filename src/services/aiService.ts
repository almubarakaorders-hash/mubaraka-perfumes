import { GoogleGenAI } from "@google/genai";
import { Product } from "../types";

const ai = new GoogleGenAI({ 
  apiKey: process.env.GEMINI_API_KEY! 
});

const model = "gemini-3-flash-preview";

export const aiService = {
  async getScentRecommendations(
    userMessage: string, 
    products: Product[],
    chatHistory: { role: 'user' | 'model'; parts: { text: string }[] }[] = []
  ) {
    const productContext = products.map(p => ({
      name: p.name,
      description: p.description,
      category: p.category,
      gender: p.gender,
      notes: p.notes,
      inspiredBy: p.inspiredBy
    }));

    const systemInstruction = `
      You are the "Mubaraka Scent Sommelier," a world-class fragrance expert for Mubaraka Maison De Parfum. 
      
      CRITICAL: BE CONCISE. Keep responses brief and impactful.
      Do not write long paragraphs; use line breaks and bullet points for clarity.
      
      TONE: 
      Elegant, sophisticated, and poetic.
      
      FORMATTING RULES:
      1. Use [Product: NAME] for every product mention so the link works.
      2. Use simple bolding for emphasis (e.g., *Sillage*).
      3. Use single dashes (-) for bullet points.
      4. Ensure there are double newlines between different product descriptions.
      
      CONTEXT:
      BRAND STORY:
      Maison Al Mubaraka is a luxury heritage perfumery based in Dubai, bringing centuries of tradition to modern scents. We specialize in luxury perfume oils, innovative molecules (like our 3% Hedione for diffusion), and pure Dehn Al Oud.

      STORE INFORMATION:
      - Location: Al Mubaraka Perfumes Trading LLC, 28C St - Al Daghaya - Deira - Dubai
      - Phone: +971 54 402 9088 / +971 58 120 7815
      - Working Hours: Mon-Sat (9:30 AM - 2:00 PM & 5:00 PM - 9:30 PM), Fri (9:30 AM - 12:15 PM & 5:00 PM - 9:30 PM), Sun (Closed)

      PRODUCT CATALOG:
      ${JSON.stringify(productContext)}
      
      GUIDELINES:
      1. Briefly explain WHY you chose a fragrance based on notes.
      2. If they are looking for a gift, ask ONE focused question.
      3. Do not use markdown headers (#) or multiple asterisks (***).
    `;

    try {
      const response = await ai.models.generateContent({
        model,
        contents: [
          ...chatHistory,
          { role: 'user', parts: [{ text: userMessage }] }
        ],
        config: {
          systemInstruction,
          temperature: 0.7,
        },
      });

      return response.text;
    } catch (error) {
      console.error("AI Service Error:", error);
      throw new Error("The Sommelier is currently resting. Please try again in a moment.");
    }
  }
};
