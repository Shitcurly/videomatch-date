"use client";

import { useParams } from "next/navigation";
import { MessagesThread } from "@/components/chat/messages-thread";

export default function ConversationPage() {
  const { id } = useParams<{ id: string }>();
  const conversationId = Number(id);

  if (!conversationId) return null;

  return <MessagesThread conversationId={conversationId} />;
}
