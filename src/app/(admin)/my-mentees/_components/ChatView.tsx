"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ImageIcon, Link2, MessageSquare, SendHorizontal, Smile } from "lucide-react";
import { cn } from "@/lib/cn";
import { Spinner } from "@/components/ui/Spinner";
import { EmptyState, LoadingState, QueryState } from "@/components/ui/States";
import { useChatImageUrl, useChatMessages, useMarkChatRead, useMentee, useSendMessage } from "./api";
import type { ChatImage, ChatMessage, Mentee } from "./data";

/**
 * Chat with a mentee (Figma 293:36203). New messages are picked up by polling
 * (see `useChatMessages`) — the backend has no push channel for the portal.
 */

function Photo({ src, alt }: { src: string; alt: string }) {
  return (
    <span className="relative size-10 shrink-0">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} width={40} height={40} className="size-10 rounded-full object-cover" />
    </span>
  );
}

/** Chat images are private files: each is shown through a short-lived signed link. */
function Attachment({ image, label }: { image: ChatImage; label: string }) {
  const url = useChatImageUrl(image.mediaAssetId);
  if (!url.data) {
    return (
      <span
        role="img"
        aria-label={url.isError ? `${label} couldn't be loaded` : label}
        className="grid size-[72px] place-items-center rounded-xl bg-[#c4c4c4] text-white"
      >
        {url.isError ? <ImageIcon aria-hidden className="size-6" /> : <Spinner size="sm" />}
      </span>
    );
  }
  return (
    <a href={url.data} target="_blank" rel="noopener noreferrer">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url.data} alt={label} className="size-[72px] rounded-xl bg-[#c4c4c4] object-cover" />
    </a>
  );
}

function Bubble({ message, menteeName }: { message: ChatMessage; menteeName: string }) {
  const mine = message.from === "me";
  return (
    <li className={cn("flex items-end gap-3", mine && "flex-row-reverse")}>
      <Photo
        src={mine ? "/my-mentees/avatar-me.png" : "/my-mentees/avatar-mentee.png"}
        alt={mine ? "You" : menteeName}
      />
      <div
        className={cn(
          "flex max-w-[75%] flex-col gap-2 rounded-xl px-3 py-2",
          mine
            ? "rounded-br-none bg-linear-to-r from-[#722fff] to-[#8509e4] text-xs leading-[19px] font-medium text-white"
            : "rounded-bl-none bg-white text-sm leading-[22px] text-slate-900",
        )}
      >
        {message.text && <p className="break-words whitespace-pre-wrap">{message.text}</p>}
        {message.images && (
          <div className="flex flex-wrap gap-2">
            {message.images.map((image, i) => (
              <Attachment key={image.mediaAssetId} image={image} label={`Attachment ${i + 1}`} />
            ))}
          </div>
        )}
      </div>
      <time className="shrink-0 pb-1 text-xs leading-[19px] text-slate-500">{message.time}</time>
    </li>
  );
}

function DaySeparator({ day }: { day: string }) {
  return (
    <li aria-hidden className="flex items-center gap-4">
      <span className="h-0.5 flex-1 rounded bg-blue-200" />
      <span className="text-xs leading-[19px] font-medium text-slate-500">{day}</span>
      <span className="h-0.5 flex-1 rounded bg-blue-200" />
    </li>
  );
}

function Conversation({ mentee }: { mentee: Mentee }) {
  const messages = useChatMessages(mentee.id);
  const send = useSendMessage(mentee.id);
  const markRead = useMarkChatRead(mentee.id);
  const [draft, setDraft] = useState("");
  const listRef = useRef<HTMLUListElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const count = messages.data?.length ?? 0;

  // Keep the newest message in view.
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [count]);

  // Opening the chat (and each new message while it's open) clears the unread count.
  const { mutate: markAsRead } = markRead;
  useEffect(() => {
    if (count > 0) markAsRead();
  }, [count, markAsRead]);

  return (
    <div className="flex flex-col gap-4 rounded-xl bg-[#fafafa] p-3 sm:p-4">
      <ul
        ref={listRef}
        aria-live="polite"
        className="flex max-h-[60dvh] min-h-[400px] flex-col gap-6 overflow-y-auto pr-1"
      >
        <QueryState
          query={messages}
          isEmpty={(d) => d.length === 0}
          loading={
            <li>
              <LoadingState variant="inline" label="Loading messages…" />
            </li>
          }
          errorTitle="Couldn't load messages"
          empty={
            <li>
              <EmptyState
                icon={MessageSquare}
                title="No messages yet"
                description={`Say hello to ${mentee.firstName}.`}
              />
            </li>
          }
        >
          {(list) =>
            list.map((m, i) => (
              <ChatItem key={m.id} message={m} newDay={i === 0 || list[i - 1].day !== m.day} menteeName={mentee.name} />
            ))
          }
        </QueryState>
      </ul>

      {send.error && (
        <p role="alert" className="text-sm leading-5 text-[#d72836]">
          {send.error.message}
        </p>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const text = draft.trim();
          if (!text || send.isPending) return;
          send.mutate({ text }, { onSuccess: () => setDraft("") });
        }}
        className="flex items-center gap-3 rounded-xl bg-white py-2.5 pr-3 pl-4"
      >
        <label htmlFor="chat-input" className="sr-only">
          Message {mentee.name}
        </label>
        <input
          id="chat-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Write your message..."
          autoComplete="off"
          maxLength={5000}
          className="min-w-0 flex-1 bg-transparent text-sm leading-[22px] text-slate-900 placeholder:text-slate-500 focus:outline-none"
        />
        <button
          type="button"
          aria-label="Add emoji"
          onClick={() => setDraft((d) => `${d}🙂`)}
          className="grid size-8 place-items-center rounded-full text-slate-500 hover:bg-gray-100"
        >
          <Smile aria-hidden className="size-5" />
        </button>
        <button
          type="button"
          aria-label="Attach images"
          disabled={send.isPending}
          onClick={() => fileRef.current?.click()}
          className="grid size-8 place-items-center rounded-full text-slate-500 hover:bg-gray-100 disabled:opacity-50"
        >
          <Link2 aria-hidden className="size-5" />
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            e.target.value = "";
            if (!files.length) return;
            // The typed text goes with the images, as one message.
            send.mutate({ text: draft.trim(), files }, { onSuccess: () => setDraft("") });
          }}
        />
        <button
          type="submit"
          aria-label="Send message"
          disabled={send.isPending}
          className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-white hover:bg-primary/90 disabled:opacity-70"
        >
          {send.isPending ? <Spinner size="sm" /> : <SendHorizontal aria-hidden className="size-4" />}
        </button>
      </form>
    </div>
  );
}

function ChatItem({ message, newDay, menteeName }: { message: ChatMessage; newDay: boolean; menteeName: string }) {
  return (
    <>
      {newDay && <DaySeparator day={message.day} />}
      <Bubble message={message} menteeName={menteeName} />
    </>
  );
}

/** `menteeId` is the mentor assignment id. */
export function ChatView({ menteeId }: { menteeId: string }) {
  const mentee = useMentee(menteeId);

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/my-mentees"
        className="self-start rounded text-base leading-6 font-semibold text-slate-900 hover:text-primary"
      >
        <span aria-hidden>← </span>Back<span className="sr-only"> to My Mentees</span>
      </Link>

      <QueryState
        query={mentee}
        loading={<LoadingState variant="block" label="Loading chat…" />}
        errorTitle="Couldn't open this chat"
      >
        {(m) => (
          <section aria-label={`Chat with ${m.name}`} className="flex flex-col gap-4 rounded-xl bg-white p-4 sm:p-8">
            <header className="flex items-center gap-3">
              <Photo src="/my-mentees/avatar-mentee.png" alt="" />
              <div>
                <h1 className="text-sm leading-[22px] text-slate-900">{m.name}</h1>
                <p className="text-xs leading-[19px] text-slate-700">{m.program}</p>
              </div>
            </header>
            <Conversation mentee={m} />
          </section>
        )}
      </QueryState>
    </div>
  );
}
