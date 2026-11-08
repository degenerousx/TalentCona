"use client";

import { useDeferredValue, useEffect, useRef, useState } from "react";
import { Hash, MessageCircle, Pin, Search, SendHorizontal, Smile, Users } from "lucide-react";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/States";
import { cn } from "@/lib/cn";
import { ActionMenu } from "./shared";
import {
  toPost,
  useCommunityChat,
  useCommunityMessageAction,
  useCommunityPins,
  useCommunityReactionKeys,
  useSendCommunityMessage,
} from "./api";
import type { Channel, Community, Post } from "./data";

const avatarGradient = "bg-linear-135 from-[#ad46ff] to-[#f6339a]";

function Avatar({ text }: { text: string }) {
  return (
    <span aria-hidden className={`grid size-10 shrink-0 place-items-center rounded-full text-sm text-white ${avatarGradient}`}>
      {text}
    </span>
  );
}

function PostItem({
  post,
  reactionKeys,
  disabled,
  onReact,
  onTogglePin,
  onReply,
  onDelete,
}: {
  post: Post;
  reactionKeys: string[];
  disabled: boolean;
  onReact: (emoji: string) => void;
  onTogglePin: () => void;
  onReply: () => void;
  onDelete: () => void;
}) {
  const addReaction = reactionKeys.find((key) => !post.reactions.some((reaction) => reaction.emoji === key));
  return (
    <li className="flex flex-col gap-3">
      {post.pinned && (
        <p className="flex items-center gap-2 pl-1 text-xs leading-4 text-amber-600">
          <Pin aria-hidden className="size-3.5" />Pinned
        </p>
      )}
      <div className="flex items-start gap-4">
        <Avatar text={post.initials} />
        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          <p className="flex items-baseline gap-3">
            <span className="text-base leading-6 text-gray-900">{post.author}</span>
            <span className="text-xs leading-4 text-gray-400">{post.time}</span>
          </p>
          <p className="text-base leading-6.5 break-words text-gray-700">{post.text}</p>
          <div className="flex flex-wrap items-center gap-2">
            {post.reactions.map((reaction) => (
              <button
                key={reaction.emoji}
                type="button"
                aria-label={`${reaction.emoji} ${reaction.count}`}
                disabled={disabled}
                onClick={() => onReact(reaction.emoji)}
                className="flex h-7.5 items-center gap-1.5 rounded-full border border-gray-200 bg-gray-50 px-2.5 text-xs text-gray-600 hover:bg-gray-100 disabled:opacity-50"
              >
                <span className="text-sm">{reaction.emoji}</span>{reaction.count}
              </button>
            ))}
            <button
              type="button"
              aria-label="Add reaction"
              disabled={disabled || !addReaction}
              onClick={() => addReaction && onReact(addReaction)}
              className="grid size-7 place-items-center rounded-full border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50"
            >
              <Smile aria-hidden className="size-4" />
            </button>
          </div>
          {post.replies > 0 && (
            <button type="button" onClick={onReply} className="flex w-fit items-center gap-2 text-sm leading-5 text-purple-600 hover:underline">
              <MessageCircle aria-hidden className="size-4" />
              {post.replies} {post.replies === 1 ? "reply" : "replies"}
            </button>
          )}
        </div>
        <ActionMenu
          label={`Actions for ${post.author}'s message`}
          items={[
            { label: post.pinned ? "Unpin Message" : "Pin Message", onSelect: onTogglePin, disabled },
            { label: "Reply", onSelect: onReply },
            { label: "Delete", onSelect: onDelete, danger: true, disabled },
          ]}
        />
      </div>
    </li>
  );
}

/** Channel chat (Figma 293:32558): community header, channel list and messages. */
export function ChannelChat({
  community,
  channels,
  channelId,
  onBack,
  onSelectChannel,
}: {
  community: Community;
  channels: Channel[];
  channelId: string;
  onBack: () => void;
  onSelectChannel: (id: string) => void;
}) {
  const [draft, setDraft] = useState("");
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const inputRef = useRef<HTMLInputElement>(null);

  const chatQuery = useCommunityChat(channelId, deferredQuery);
  const pinsQuery = useCommunityPins(channelId);
  const reactionKeysQuery = useCommunityReactionKeys();
  const sendMutation = useSendCommunityMessage(community.id, channelId);
  const addReaction = useCommunityMessageAction(community.id, channelId, "react");
  const pinMessage = useCommunityMessageAction(community.id, channelId, "pin");
  const unpinMessage = useCommunityMessageAction(community.id, channelId, "unpin");
  const deleteMessage = useCommunityMessageAction(community.id, channelId, "delete");

  useEffect(() => {
    document.querySelector("main")?.scrollTo({ top: 0 });
  }, []);

  const channel = channels.find((item) => item.id === channelId);
  const queryError = chatQuery.error ?? pinsQuery.error ?? reactionKeysQuery.error;
  const queryLoading = chatQuery.isLoading || pinsQuery.isLoading || reactionKeysQuery.isLoading;
  const mutationError =
    sendMutation.error ?? addReaction.error ?? pinMessage.error ?? unpinMessage.error ?? deleteMessage.error;
  const mutationPending =
    sendMutation.isPending || addReaction.isPending || pinMessage.isPending || unpinMessage.isPending || deleteMessage.isPending;

  if (!channel) return <ErrorState error={new Error("The selected channel is no longer available.")} title="Channel not found" />;
  if (queryLoading) return <LoadingState variant="block" label="Loading channel messages…" />;
  if (queryError) {
    return (
      <ErrorState
        error={queryError}
        title="Couldn't load channel"
        onRetry={() => {
          void chatQuery.refetch();
          void pinsQuery.refetch();
          void reactionKeysQuery.refetch();
        }}
        retrying={chatQuery.isFetching || pinsQuery.isFetching || reactionKeysQuery.isFetching}
      />
    );
  }

  const pinnedMessageIds = new Set((pinsQuery.data ?? []).map((pin) => pin.messageId));
  const posts = (chatQuery.data?.pages.flatMap((page) => page.items) ?? []).map((message) =>
    toPost(message, pinnedMessageIds),
  );
  const reactionKeys = reactionKeysQuery.data?.reactionKeys ?? [];

  const send = () => {
    const text = draft.trim();
    if (!text || sendMutation.isPending) return;
    sendMutation.mutate(text, { onSuccess: () => setDraft("") });
  };
  const reply = (author: string) => {
    setDraft(`@${author} `);
    inputRef.current?.focus();
  };

  return (
    <div className="flex flex-col gap-6">
      <button type="button" onClick={onBack} className="w-fit text-base leading-6 font-semibold text-slate-900 hover:text-primary">
        ← Back
      </button>
      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
        <header className="flex items-start gap-4 border-b border-black/10 px-8 pt-6 pb-6">
          <span
            role="img"
            aria-label={`${community.name} icon`}
            className="grid size-16 shrink-0 place-items-center rounded-2xl bg-purple-100 bg-cover bg-center bg-no-repeat text-2xl font-semibold text-purple-700"
            style={community.iconUrl ? { backgroundImage: `url(${JSON.stringify(community.iconUrl)})` } : undefined}
          >
            {!community.iconUrl && community.name.slice(0, 1).toUpperCase()}
          </span>
          <div className="flex min-w-0 flex-col gap-2">
            <h1 className="text-2xl leading-8 text-gray-900">{community.name}</h1>
            <p className="text-base leading-6 text-gray-600">{community.description}</p>
            <div className="flex flex-wrap items-center gap-4">
              <span className="flex items-center gap-1 text-sm leading-5 text-gray-500">
                <Users aria-hidden className="size-4" />{community.memberCount.toLocaleString()} members
              </span>
              <span className="rounded-lg bg-[#eceef2] px-2 py-0.5 text-xs leading-4 text-[#030213]">{community.category}</span>
            </div>
          </div>
        </header>

        <div className="flex flex-col md:flex-row">
          <nav aria-label="Channels" className="flex shrink-0 flex-col gap-3 border-b border-gray-200 px-4 pt-6 pb-4 md:w-56 md:border-r md:border-b-0">
            <h2 className="px-2 text-xs leading-4 tracking-[0.6px] text-gray-500 uppercase">Channels</h2>
            <ul className="flex flex-col gap-0.5">
              {channels.map((item) => {
                const current = item.id === channel.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-current={current ? "page" : undefined}
                      onClick={() => onSelectChannel(item.id)}
                      className={cn(
                        "flex h-10 w-full items-center justify-between gap-2 rounded-[10px] px-3 text-sm leading-5",
                        current ? "bg-purple-50 text-purple-700" : "text-gray-700 hover:bg-gray-50",
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Hash aria-hidden className="size-4 shrink-0" />
                        <span className="truncate">{item.name}</span>
                      </span>
                      {!current && item.unread > 0 && (
                        <span className="grid size-5 shrink-0 place-items-center rounded-full bg-red-500 text-xs text-white">{item.unread}</span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          <section aria-label={`#${channel.name}`} className="flex min-w-0 flex-1 flex-col">
            <div className="flex items-center justify-between gap-4 border-b border-gray-200 px-8 py-4">
              <div className="flex min-w-0 items-center gap-2">
                <Hash aria-hidden className="size-5 shrink-0 text-gray-400" />
                <h2 className="text-lg leading-7 text-gray-900">{channel.name}</h2>
                <span aria-hidden className="text-gray-400">·</span>
                <p className="truncate text-sm leading-5 text-gray-500">{channel.description}</p>
              </div>
              <div className="flex items-center gap-2">
                {searching && (
                  <input
                    type="search"
                    autoFocus
                    aria-label={`Search #${channel.name}`}
                    placeholder="Search messages"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    className="h-8 w-44 rounded-lg border border-gray-300 px-3 text-sm focus:border-primary focus:outline-none"
                  />
                )}
                <button
                  type="button"
                  aria-label={searching ? "Close search" : "Search messages"}
                  aria-pressed={searching}
                  onClick={() => {
                    setSearching((value) => !value);
                    setQuery("");
                  }}
                  className="grid h-8 w-9 place-items-center rounded-lg text-gray-500 hover:bg-gray-100"
                >
                  <Search aria-hidden className="size-4" />
                </button>
              </div>
            </div>

            {mutationError && <ErrorState error={mutationError} title="Couldn't update channel messages" />}
            <ul className="flex flex-col gap-8 px-8 py-6">
              {posts.map((post) => (
                <PostItem
                  key={post.id}
                  post={post}
                  reactionKeys={reactionKeys}
                  disabled={mutationPending}
                  onReact={(reactionKey) => addReaction.mutate({ messageId: post.id, reactionKey })}
                  onTogglePin={() => (post.pinned ? unpinMessage : pinMessage).mutate({ messageId: post.id })}
                  onReply={() => reply(post.author)}
                  onDelete={() => deleteMessage.mutate({ messageId: post.id })}
                />
              ))}
              {posts.length === 0 && (
                <li className="py-10">
                  <EmptyState
                    title={deferredQuery ? "No messages match your search" : `No messages in #${channel.name} yet`}
                    description={deferredQuery ? "Try a different search." : "Send the first message in this channel."}
                  />
                </li>
              )}
            </ul>
            {chatQuery.hasNextPage && (
              <div className="px-8 pb-4">
                <button
                  type="button"
                  disabled={chatQuery.isFetchingNextPage}
                  onClick={() => void chatQuery.fetchNextPage()}
                  className="text-sm font-medium text-purple-600 hover:underline disabled:opacity-50"
                >
                  {chatQuery.isFetchingNextPage ? "Loading…" : "Load older messages"}
                </button>
              </div>
            )}
            <form
              onSubmit={(event) => {
                event.preventDefault();
                send();
              }}
              className="mt-auto flex items-center gap-4 border-t border-gray-200 px-8 py-5"
            >
              <Avatar text="AD" />
              <input
                ref={inputRef}
                aria-label={`Message #${channel.name}`}
                placeholder={`Message #${channel.name}`}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                className="h-9 min-w-0 flex-1 rounded-lg border border-[#e0e0e0] px-3 text-sm text-gray-900 placeholder:text-[#717182] focus:border-primary focus:outline-none"
              />
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  aria-label="File attachments are unavailable"
                  title="File upload is not connected in this module."
                  disabled
                  className="grid size-8 place-items-center rounded-lg text-gray-400"
                >
                  <span aria-hidden className="text-lg">+</span>
                </button>
                <button
                  type="button"
                  aria-label="Insert emoji"
                  onClick={() => {
                    setDraft((value) => `${value}🙂`);
                    inputRef.current?.focus();
                  }}
                  className="grid size-8 place-items-center rounded-lg text-gray-600 hover:bg-gray-100"
                >
                  <Smile aria-hidden className="size-4" />
                </button>
                <button
                  type="submit"
                  aria-label="Send message"
                  disabled={!draft.trim() || sendMutation.isPending}
                  className="grid h-8 w-10 place-items-center rounded-lg bg-purple-600 text-white hover:bg-purple-700 disabled:opacity-50"
                >
                  <SendHorizontal aria-hidden className="size-4" />
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
