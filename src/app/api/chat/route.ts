// Streaming chat route that calls Gemini and returns streamed text.
import { NextRequest, NextResponse } from "next/server";
import type { MessageRole } from "@/types/chat";
import { streamGeminiResponse } from "@/lib/openai";
import { checkRateLimit } from "@/utils/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ChatRequestBody {
  history?: Array<{ role: MessageRole; content: string }>;
  userId?: string;
  model?: string;
}

function isQuotaError(message: string) {
  const normalized = message.toLowerCase();
  return (
    normalized.includes("429") ||
    normalized.includes("quota exceeded") ||
    normalized.includes("too many requests")
  );
}

function getRetrySeconds(message: string) {
  const inlineMatch = message.match(/retry in ([\d.]+)s/i);
  if (inlineMatch?.[1]) {
    return Math.ceil(Number.parseFloat(inlineMatch[1]));
  }

  const jsonMatch = message.match(/"retryDelay":"(\d+)s"/i);
  if (jsonMatch?.[1]) {
    return Number.parseInt(jsonMatch[1], 10);
  }

  return null;
}

function toErrorMessage(error: unknown) {
  const raw = error instanceof Error ? error.message : "Unknown server error.";

  if (isQuotaError(raw)) {
    const retrySeconds = getRetrySeconds(raw);
    const retryText =
      retrySeconds !== null ? ` Retry after about ${retrySeconds}s.` : "";
    return `Gemini quota exceeded for this API key/project.${retryText} Enable billing or raise Gemini quota in Google AI Studio / Google Cloud.`;
  }

  // Keep unknown provider errors readable and short.
  return raw.split("\n")[0]?.slice(0, 220) ?? "Unknown server error.";
}

function getClientKey(request: NextRequest) {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    return forwardedFor.split(",")[0]?.trim() || "anonymous";
  }

  return request.headers.get("x-real-ip") ?? "anonymous";
}

function getNumericEnv(name: string, fallback: number) {
  const value = process.env[name];
  if (!value) {
    return fallback;
  }

  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function normalizeUserId(value: unknown) {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 128) {
    return null;
  }

  return trimmed;
}

function normalizeModel(value: unknown) {
  if (typeof value !== "string") {
    return undefined;
  }

  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 64) {
    return undefined;
  }

  return trimmed;
}

export async function POST(request: NextRequest) {
  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json(
      { error: "Missing GEMINI_API_KEY on the server." },
      { status: 500 },
    );
  }

  const payload = (await request.json().catch(() => ({}))) as ChatRequestBody;
  const preferredModel = normalizeModel(payload.model);
  const clientKey = getClientKey(request);
  const userId = normalizeUserId(payload.userId);
  const identityKey = userId ? `user:${userId}` : `ip:${clientKey}`;
  const perMinuteLimit = getNumericEnv("MAX_MESSAGES_PER_MINUTE", 20);
  const perHourLimit = getNumericEnv("MAX_MESSAGES_PER_HOUR", 120);
  const perDayLimit = getNumericEnv("MAX_MESSAGES_PER_DAY", 500);
  const maxUserMessageLength = getNumericEnv("MAX_USER_MESSAGE_LENGTH", 2000);
  const maxHistoryMessageLength = getNumericEnv("MAX_HISTORY_MESSAGE_LENGTH", 12000);

  const minuteCheck = checkRateLimit(
    `chat:minute:${identityKey}`,
    perMinuteLimit,
    60_000,
  );
  if (!minuteCheck.success) {
    return NextResponse.json(
      {
        error: "Message rate limit reached. Please retry shortly.",
        resetAt: minuteCheck.resetAt,
      },
      { status: 429 },
    );
  }

  const hourCheck = checkRateLimit(
    `chat:hour:${identityKey}`,
    perHourLimit,
    60 * 60 * 1000,
  );
  if (!hourCheck.success) {
    return NextResponse.json(
      {
        error: "Hourly message limit reached for this user.",
        resetAt: hourCheck.resetAt,
      },
      { status: 429 },
    );
  }

  const dayCheck = checkRateLimit(
    `chat:day:${identityKey}`,
    perDayLimit,
    24 * 60 * 60 * 1000,
  );
  if (!dayCheck.success) {
    return NextResponse.json(
      {
        error: "Daily message limit reached for this user.",
        resetAt: dayCheck.resetAt,
      },
      { status: 429 },
    );
  }

  const history = (payload.history ?? [])
    .filter(
      (entry) =>
        (entry.role === "user" || entry.role === "assistant") &&
        typeof entry.content === "string" &&
        entry.content.trim().length > 0 &&
        entry.content.length <= maxHistoryMessageLength,
    )
    .slice(-20);

  if (history.length === 0) {
    return NextResponse.json({ error: "Message history is required" }, { status: 400 });
  }

  const latestUserMessage = [...history]
    .reverse()
    .find((entry) => entry.role === "user")?.content;

  if (!latestUserMessage) {
    return NextResponse.json(
      { error: "Latest user message is missing from history." },
      { status: 400 },
    );
  }

  if (latestUserMessage.length > maxUserMessageLength) {
    return NextResponse.json(
      {
        error: `Message too long. Maximum allowed length is ${maxUserMessageLength} characters.`,
      },
      { status: 400 },
    );
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const token of streamGeminiResponse(history, preferredModel)) {
          controller.enqueue(encoder.encode(token));
        }
      } catch (error) {
        const message = toErrorMessage(error);
        controller.enqueue(
          encoder.encode(
            `\n\n[NeuroChat error] ${message}`,
          ),
        );
      } finally {
        controller.close();
      }
    },
  });

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
