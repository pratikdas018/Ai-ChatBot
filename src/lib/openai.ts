// Gemini streaming client wrapper used by the chat API route.
import {
  GoogleGenerativeAI,
  type Content,
  type GenerativeModel,
} from "@google/generative-ai";
import type { MessageRole } from "@/types/chat";

let cachedClient: GoogleGenerativeAI | null = null;
let cachedWorkingModel: string | null = null;

function getGeminiClient(): GoogleGenerativeAI {
  if (cachedClient) {
    return cachedClient;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Missing GEMINI_API_KEY environment variable.");
  }

  cachedClient = new GoogleGenerativeAI(apiKey);
  return cachedClient;
}

function getModelCandidates(preferredModel?: string) {
  const configured = process.env.GEMINI_MODEL?.trim();
  const preferred = preferredModel?.trim();
  const candidates = [
    preferred,
    configured,
    cachedWorkingModel,
    "gemini-2.0-flash",
    "gemini-2.0-flash-001",
    "gemini-2.5-flash",
    "gemini-1.5-flash",
  ].filter((entry): entry is string => Boolean(entry));

  const unique: string[] = [];
  for (const candidate of candidates) {
    if (!unique.includes(candidate)) {
      unique.push(candidate);
    }
  }

  return unique;
}

function isMissingModelError(error: unknown) {
  const message = error instanceof Error ? error.message.toLowerCase() : "";
  return (
    message.includes("404") ||
    message.includes("not found for api version") ||
    message.includes("is not supported for generatecontent")
  );
}

function isQuotaOrRateLimitError(error: unknown) {
  const message = error instanceof Error ? error.message.toLowerCase() : "";
  return (
    message.includes("429") ||
    message.includes("quota exceeded") ||
    message.includes("too many requests") ||
    message.includes("resource_exhausted")
  );
}

function toGeminiRole(role: MessageRole): "user" | "model" {
  return role === "assistant" ? "model" : "user";
}

export async function* streamGeminiResponse(
  history: Array<{ role: MessageRole; content: string }>,
  preferredModel?: string,
) {
  const gemini = getGeminiClient();
  const candidates = getModelCandidates(preferredModel);
  const systemInstruction =
    "You are NeuroChat, a concise and helpful assistant for SaaS users.";

  const contents: Content[] = [
    { role: "user", parts: [{ text: systemInstruction }] },
    { role: "model", parts: [{ text: "Understood." }] },
    ...history.map((message) => ({
      role: toGeminiRole(message.role),
      parts: [{ text: message.content }],
    })),
  ];

  let lastError: unknown = null;

  for (const modelName of candidates) {
    const model: GenerativeModel = gemini.getGenerativeModel({
      model: modelName,
    });

    try {
      const result = await model.generateContentStream({
        contents,
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 2048,
        },
      });

      cachedWorkingModel = modelName;

      for await (const chunk of result.stream) {
        const text = chunk.text();
        if (text) {
          yield text;
        }
      }

      return;
    } catch (error) {
      lastError = error;
      // Keep trying other models when a model is missing or currently throttled.
      if (!isMissingModelError(error) && !isQuotaOrRateLimitError(error)) {
        throw error;
      }
    }
  }

  const fallbackHint = isQuotaOrRateLimitError(lastError)
    ? `All configured Gemini models are currently quota-limited for this key (${candidates.join(", ")}).`
    : process.env.GEMINI_MODEL
      ? `Configured GEMINI_MODEL (${process.env.GEMINI_MODEL}) is not available for this key.`
      : "No compatible default Gemini model was found.";

  const lastMessage = lastError instanceof Error ? lastError.message : "Unknown error.";
  throw new Error(`${fallbackHint} Last error: ${lastMessage}`);
}
