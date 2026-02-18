// Supported model options shown in the chat UI.
export const CHAT_MODEL_OPTIONS = [
  "gemini-2.0-flash",
  "gemini-2.0-flash-001",
  "gemini-2.5-flash",
  "gemini-1.5-flash",
] as const;

export type ChatModelOption = (typeof CHAT_MODEL_OPTIONS)[number];

export function getDefaultChatModel(): ChatModelOption {
  const configured = process.env.NEXT_PUBLIC_DEFAULT_MODEL;
  if (
    configured &&
    CHAT_MODEL_OPTIONS.includes(configured as ChatModelOption)
  ) {
    return configured as ChatModelOption;
  }

  return CHAT_MODEL_OPTIONS[0];
}
