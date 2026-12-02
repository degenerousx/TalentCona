import type { Metadata } from "next";
import { ChatView } from "../../_components/ChatView";

type Props = { params: Promise<{ menteeId: string }> };

export const metadata: Metadata = { title: "Chat · My Mentees" };

/** `menteeId` is the mentor assignment id. */
export default async function ChatPage({ params }: Props) {
  return <ChatView menteeId={(await params).menteeId} />;
}
