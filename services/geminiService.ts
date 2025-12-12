import { GoogleGenAI, ChatSession, GenerativeModel } from "@google/genai";
import { Coordinates, ChatMode, GroundingChunk, SearchFilters } from "../types";

// Initialize the client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

interface SendMessageOptions {
  message: string;
  history: { role: string; parts: { text: string }[] }[];
  location: Coordinates;
  mode: ChatMode;
  filters?: SearchFilters;
}

interface GeminiResponse {
  text: string;
  groundingChunks?: GroundingChunk[];
}

export const sendMessageToGemini = async ({
  message,
  history,
  location,
  mode,
  filters
}: SendMessageOptions): Promise<GeminiResponse> => {
  try {
    let modelName = 'gemini-2.5-flash';
    let tools: any[] = [];
    let toolConfig: any = undefined;

    // Construct the final message to send
    let finalMessage = message;

    if (mode === ChatMode.GEO_EXPERT) {
      // Use Flash for Grounding (Maps + Search)
      modelName = 'gemini-2.5-flash';
      tools = [
        { googleSearch: {} },
        { googleMaps: {} }
      ];
      toolConfig = {
        retrievalConfig: {
          latLng: {
            latitude: location.lat,
            longitude: location.lng
          }
        }
      };

      // Apply Filters if present
      if (filters) {
        let filterInstructions = [];
        if (filters.category !== 'All') {
          filterInstructions.push(`only show places that are strictly of category '${filters.category}'`);
        }
        if (filters.rating !== 'Any') {
          filterInstructions.push(`only show places with a rating of ${filters.rating} stars or higher`);
        }

        if (filterInstructions.length > 0) {
          finalMessage = `${message}\n\n[SYSTEM: STRICT FILTERING APPLIED. You must ${filterInstructions.join(' AND ')}. Do not list places that do not match these criteria.]`;
        }
      }

    } else {
      // Use Pro for deep reasoning
      modelName = 'gemini-3-pro-preview';
    }

    const modelOptions: any = {
      model: modelName,
      config: {
        systemInstruction: mode === ChatMode.GEO_EXPERT 
          ? "You are a helpful location-aware assistant. Use the provided tools to find real-world information. When asked for directions, always try to provide a Google Maps route link in your response sources and summarize the traffic conditions if available. Be specific. If filters are provided, adhere to them strictly."
          : "You are a highly intelligent AI assistant capable of complex reasoning and creative writing.",
      }
    };

    if (tools.length > 0) {
      modelOptions.config.tools = tools;
    }
    if (toolConfig) {
      modelOptions.config.toolConfig = toolConfig;
    }

    const contents = [
      ...history.map(h => ({
        role: h.role,
        parts: h.parts
      })),
      {
        role: 'user',
        parts: [{ text: finalMessage }]
      }
    ];

    const response = await ai.models.generateContent({
      ...modelOptions,
      contents: contents
    });

    const text = response.text || "I couldn't generate a text response.";
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks as GroundingChunk[] | undefined;

    return {
      text,
      groundingChunks
    };

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};
