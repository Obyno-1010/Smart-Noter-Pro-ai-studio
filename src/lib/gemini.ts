import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });

export const getGeminiModelName = () => {
  return "gemini-3-flash-preview";
};

// Transcription Helper using Multimodal prompting
export async function transcribeAudio(audioBase64: string, mimeType: string) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          parts: [
            { text: "Transcribe this audio with high accuracy for Nigerian accents (including Nigerian English, Pidgin, and local cultural context). Detect multiple speakers and label them as 'Speaker 1', 'Speaker 2', etc. Return a JSON array of objects with 'speaker', 'text', and 'timestamp' (in seconds) keys. Ensure slang and local nuances are captured correctly. Only return the JSON." },
            { inlineData: { data: audioBase64, mimeType } }
          ]
        }
      ],
      config: {
        responseMimeType: "application/json"
      }
    });

    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("Transcription error:", error);
    throw error;
  }
}

// Analysis Helper
export async function analyzeNote(transcript: any[]) {
  const text = transcript.map(t => `${t.speaker}: ${t.text}`).join("\n");
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Analyze this transcript and return a JSON object with: 
      'summary' (a concise overview), 
      'keyPoints' (array of strings), 
      'actionItems' (array of strings),
      'patterns' (predictive insights about common themes or behaviors).
      
      Transcript:
      ${text}`,
      config: {
        responseMimeType: "application/json"
      }
    });

    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("Analysis error:", error);
    throw error;
  }
}
