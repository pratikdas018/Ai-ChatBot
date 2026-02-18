// Conversation and message document shapes stored in Firestore.
import type { MessageRole } from "@/types/chat";

export interface ConversationModel {
  id: string;
  userId: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  lastMessage?: string;
  tags?: string[];
  model?: string;
}

export interface ChatModel {
  id: string;
  conversationId: string;
  userId: string;
  role: MessageRole;
  content: string;
  createdAt: number;
}
