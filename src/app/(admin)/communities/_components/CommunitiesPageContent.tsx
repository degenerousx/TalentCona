"use client";

import { useState } from "react";
import { Icon } from "@iconify/react";

const communityList = [
  { name: "Frontend Engineering", members: 342, channels: 8, status: "Active", accent: "#f6f1ff", active: true, emoji: "💻" },
  { name: "Data Science", members: 287, channels: 6, status: "Active", accent: "#f4f6fb", emoji: "📊" },
  { name: "UX Design", members: 198, channels: 5, status: "Active", accent: "#f4f6fb", emoji: "🎨" },
  { name: "Backend Development", members: 256, channels: 7, status: "Active", accent: "#f4f6fb", emoji: "⚙️" },
  { name: "Mobile Development", members: 145, channels: 4, status: "Active", accent: "#f4f6fb", emoji: "📱" },
];

const activity = [
  { initials: "J", name: "John Doe", action: "posted in #general", time: "2 minutes ago" },
  { initials: "J", name: "Jane Smith", action: "joined the Communities", time: "15 minutes ago" },
  { initials: "M", name: "Mike Johnson", action: "posted in #help", time: "1 hour ago" },
  { initials: "S", name: "Sarah Wilson", action: "reacted to a message", time: "2 hours ago" },
];

const channelRows = [
  { name: "general", description: "General discussions", members: 342, messages: 1240, active: true },
  { name: "announcements", description: "Official announcements only", members: 342, messages: 45, active: true },
  { name: "resources", description: "Share learning resources", members: 298, messages: 567, active: true },
  { name: "help", description: "Ask for help and support", members: 312, messages: 892, active: true },
  { name: "showcase", description: "Show off your projects", members: 256, messages: 234, active: true },
  { name: "off-topic", description: "Non-course related chat", members: 189, messages: 456, active: false },
  { name: "jobs", description: "Job opportunities and career", members: 278, messages: 123, active: true },
  { name: "random", description: "Random conversations", members: 156, messages: 678, active: false },
];

const memberRows = [
  { initials: "J", name: "John Doe", email: "john@email.com", joined: "2026-01-15", messages: 234, status: "active" },
  { initials: "J", name: "Jane Smith", email: "jane@email.com", joined: "2026-01-10", messages: 567, status: "active" },
  { initials: "M", name: "Mike Johnson", email: "mike@email.com", joined: "2026-02-01", messages: 89, status: "suspended" },
  { initials: "S", name: "Sarah Wilson", email: "sarah@email.com", joined: "2026-02-15", messages: 145, status: "active" },
  { initials: "D", name: "David Brown", email: "david@email.com", joined: "2025-12-01", messages: 892, status: "active" },
];

const pendingRows = [
  { initials: "J", name: "John Doe", email: "john@email.com", request: "2026-01-15", program: "Mobile Dev & UI/UX" },
  { initials: "J", name: "Jane Smith", email: "jane@email.com", request: "2026-01-10", program: "Mobile Dev & UI/UX" },
  { initials: "M", name: "Mike Johnson", email: "mike@email.com", request: "2026-02-01", program: "Mobile Dev & UI/UX" },
  { initials: "S", name: "Sarah Wilson", email: "sarah@email.com", request: "2026-02-15", program: "Mobile Dev & UI/UX" },
  { initials: "D", name: "David Brown", email: "david@email.com", request: "2025-12-01", program: "Mobile Dev & UI/UX" },
];

function getAvatarTone(index: number) {
  return ["bg-violet-200 text-violet-800", "bg-sky-200 text-sky-800", "bg-emerald-200 text-emerald-800"][index % 3];
}

export default function CommunitiesPageContent() {
  const [selectedTab, setSelectedTab] = useState<"overview" | "channels" | "members">("overview");
  const [showCreateCommunity, setShowCreateCommunity] = useState(false);
  const [showCreateChannel, setShowCreateChannel] = useState(false);
  const [channelMenuOpen, setChannelMenuOpen] = useState<string | null>(null);
  const [activeChannel, setActiveChannel] = useState<string | null>(null);
  const [memberFilterOpen, setMemberFilterOpen] = useState(false);
  const [memberFilter, setMemberFilter] = useState("All Statuses");
  const [manageMember, setManageMember] = useState<null | { initials: string; name: string; email: string }>(null);

  const channelTags = [
    { label: "general", tone: "bg-[#dff5ea] text-[#137c4b]" },
    { label: "announcements", tone: "bg-[#f5ebff] text-[#6d4eea]" },
    { label: "help-support", tone: "bg-[#ffe8e8] text-[#d14d4d]" },
    { label: "showcase", tone: "bg-[#fff0d9] text-[#cb7a00]" },
    { label: "resources", tone: "bg-[#e9f3ff] text-[#2d6fe8]" },
    { label: "off-topic", tone: "bg-[#f3e1ff] text-[#a560d5]" },
  ];

  const posts = [
    {
      initials: "AT",
      name: "Admin Team",
      time: "2 hours ago",
      text: "Welcome to TalentCona Community! This is your space to connect, learn, and grow together. Please read our community guidelines and introduce yourself!",
      reactions: { heart: 24, clap: 18, smile: 0 },
      replies: 12,
      accent: "bg-[#f6d9ff] text-[#7a3bb1]",
    },
    {
      initials: "SC",
      name: "Sarah Chen",
      time: "1 hour ago",
      text: "Quick tip for Front-End Development Program beginners: Always use the key prop when rendering lists! It helps Front-End Development Program identify which items have changed.",
      reactions: { heart: 15, clap: 8, smile: 0 },
      replies: 6,
      accent: "bg-[#ffe5ef] text-[#d65f8f]",
    },
    {
      initials: "MR",
      name: "Michael Rodriguez",
      time: "45 min ago",
      text: "Just completed my first full-stack project! Thanks to everyone who helped me along the way. The mentorship here is incredible!",
      reactions: { heart: 22, clap: 14, smile: 0 },
      replies: 8,
      accent: "bg-[#fbe5ff] text-[#8c4fb5]",
    },
    {
      initials: "EJ",
      name: "Emily Johnson",
      time: "30 min ago",
      text: "Does anyone have recommendations for CSS grid resources? I'm struggling with the gallery layout assignment. Any help would be appreciated.",
      reactions: { heart: 5, clap: 0, smile: 0 },
      replies: 4,
      accent: "bg-[#f9d7c8] text-[#9a5a35]",
    },
    {
      initials: "DK",
      name: "David Kim",
      time: "15 min ago",
      text: "Pro tip: Use Front-End Development Program DevTools to debug your components. It's a game changer for understanding component state and props!",
      reactions: { heart: 10, clap: 1, smile: 0 },
      replies: 3,
      accent: "bg-[#d4ebff] text-[#2666cc]",
    },
  ];

  if (showCreateCommunity) {
    return (
      <div className="min-h-[calc(100vh-86px)] bg-[#f3f3f3] px-4 py-5 sm:px-5 md:px-6">
        <div className="mx-auto w-full max-w-[1280px] bg-transparent">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-[28px] font-semibold tracking-[-0.06em] text-[#2d2d33] sm:text-[30px] md:text-[34px]">Create Community</h2>
            <button
              type="button"
              aria-label="Close create community"
              onClick={() => setShowCreateCommunity(false)}
              className="text-[52px] font-light leading-none text-[#2d2d33] transition hover:text-slate-900"
            >
              ×
            </button>
          </div>

          <div className="space-y-5">
            <label className="block">
              <span className="mb-2 block text-[17px] font-medium text-[#2f2f34]">Community Name <span className="text-red-500">*</span></span>
              <input
                type="text"
                defaultValue="Full-Stack Development"
                className="h-[52px] w-full rounded-xl border border-[#d6d9dd] bg-transparent px-4 text-[17px] text-[#32353d] shadow-none outline-none transition focus:border-[#7b6bd3]"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-[17px] font-medium text-[#2f2f34]">Description <span className="text-red-500">*</span></span>
              <textarea
                rows={3}
                defaultValue="Brief description of the community"
                className="w-full resize-none rounded-xl border border-[#d6d9dd] bg-transparent px-4 py-3 text-[17px] text-[#32353d] outline-none transition focus:border-[#7b6bd3]"
              />
            </label>

            <div>
              <span className="mb-2 block text-[17px] font-medium text-[#2f2f34]">Cover Image <span className="text-red-500">*</span></span>
              <label className="flex min-h-[240px] cursor-pointer flex-col items-center justify-center gap-4 rounded-[18px] border-2 border-dashed border-[#d8d8dc] bg-[#f7f7f7] text-center transition hover:border-[#7b6bd3] hover:bg-[#f3f0ff]">
                <div className="flex h-[68px] w-[68px] items-center justify-center rounded-[12px] border-[2.5px] border-[#2a2a33] bg-transparent text-[#2a2a33]">
                  <svg viewBox="0 0 24 24" className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="M7 15l3-3 2 2 4-5 5 6" />
                    <circle cx="9" cy="9" r="1.5" />
                  </svg>
                </div>
                <div>
                  <p className="text-[18px] font-medium text-[#2f2f34] sm:text-[20px]">Click to upload cover image</p>
                  <p className="mt-1 text-[16px] text-[#7a7d87]">PNG, JPG up to 10MB</p>
                </div>
                <input type="file" accept="image/png,image/jpeg" className="hidden" />
              </label>
            </div>
          </div>

          <div className="mt-8 flex justify-end gap-4">
            <button
              type="button"
              onClick={() => setShowCreateCommunity(false)}
              className="inline-flex h-[56px] items-center justify-center rounded-xl border border-[#d6d9dd] bg-white px-7 text-[17px] font-medium text-[#2e2f38] shadow-[0_1px_0_rgba(15,23,42,0.04)] transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              className="inline-flex h-[56px] items-center justify-center rounded-xl bg-[#2e2d72] px-7 text-[17px] font-semibold text-white shadow-[0_10px_18px_rgba(45,42,114,0.18)] transition hover:bg-[#242264]"
            >
              Create Community
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (activeChannel) {
    return (
      <div className="min-h-[calc(100vh-86px)] bg-[#f3f3f4] px-4 py-5">
        <div className="mx-auto max-w-[1180px] rounded-[12px] border border-[#e7e7e7] bg-[#f4f4f4] shadow-[0_8px_20px_rgba(15,23,42,0.02)]">
          <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4 text-[15px] font-medium text-slate-700">
            <button
              type="button"
              aria-label="Back to channel list"
              onClick={() => setActiveChannel(null)}
              className="inline-flex items-center gap-2 text-slate-700 transition hover:text-slate-900"
            >
              <span aria-hidden="true" className="text-xl leading-none">←</span>
              <span>Back</span>
            </button>
          </div>

          <div className="p-5">
            <div className="rounded-[12px] border border-[#e9e9e9] bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.02)]">
              <div className="mb-4 flex items-center gap-3 border-b border-slate-200 pb-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-[10px] bg-[#efe8ff] text-xl shadow-inner ring-1 ring-violet-100">
                  <span>💻</span>
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-[29px] font-bold leading-tight tracking-[-0.05em] text-slate-900">
                    Front-End Development Program Developers Hub
                  </h2>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-[13px] text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Icon icon="mdi:account-group" className="size-4" />
                      15,420 members
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eaf5ee] px-2.5 py-1 text-[11px] font-medium text-[#4d6753]">
                      Programming
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-[10px] bg-[#f5f5f5] p-3">
                <div className="mb-4 flex items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {channelTags.map((tag) => (
                      <span key={tag.label} className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${tag.tone}`}>
                        # {tag.label}
                      </span>
                    ))}
                  </div>
                  <label className="flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-slate-500 shadow-sm">
                    <Icon icon="mdi:magnify" className="size-4" />
                    <input placeholder="Search" className="w-28 bg-transparent text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none" />
                  </label>
                </div>

                <div className="space-y-3">
                  {posts.map((post) => (
                    <article key={`${post.name}-${post.time}`} className="rounded-[12px] bg-white p-4 shadow-[0_1px_0_rgba(15,23,42,0.02)] ring-1 ring-slate-100">
                      <div className="flex items-start gap-3">
                        <div className={`mt-0.5 flex h-9 w-9 items-center justify-center rounded-full text-[11px] font-bold ${post.accent}`}>
                          {post.initials}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2 text-[12px] font-medium text-slate-500">
                              <span className="font-semibold text-slate-800">{post.name}</span>
                              <span>•</span>
                              <span>{post.time}</span>
                            </div>
                            <button type="button" className="text-slate-400 transition hover:text-slate-600">
                              <Icon icon="mdi:dots-vertical" className="size-4" />
                            </button>
                          </div>

                          <p className="mt-2 text-[15px] leading-7 text-slate-700">{post.text}</p>

                          <div className="mt-3 flex items-center gap-5 text-[12px] text-slate-500">
                            <span className="inline-flex items-center gap-1.5">
                              <Icon icon="mdi:heart-outline" className="size-4" />
                              {post.reactions.heart}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <Icon icon="mdi:thumb-up-outline" className="size-4" />
                              {post.reactions.clap}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <Icon icon="mdi:emoticon-happy-outline" className="size-4" />
                              {post.reactions.smile}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <Icon icon="mdi:chat-outline" className="size-4" />
                              {post.replies}
                            </span>
                          </div>
                        </div>
                      </div>
                    </article>
                  ))}

                  <div className="rounded-[10px] border border-slate-200 bg-white p-2">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f0e9ff] text-[11px] font-bold text-violet-700">
                        YO
                      </div>
                      <div className="flex-1 rounded-[8px] border border-slate-200 bg-[#f9fafb] px-3 py-2 text-sm text-slate-500">
                        Message #general
                      </div>
                      <button type="button" className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-violet-100 text-violet-700">
                        <Icon icon="mdi:send" className="size-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[760px] w-full overflow-hidden rounded-[18px] border border-slate-200 bg-[#f3f5f9] shadow-sm">
      {showCreateChannel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/10 p-4">
          <div className="w-full max-w-[980px] rounded-[16px] border border-slate-200 bg-[#f4f4f4] p-6 shadow-[0_18px_40px_rgba(15,23,42,0.15)]">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="text-[30px] font-semibold tracking-[-0.04em] text-slate-900">Create Channel</h3>
              <button
                type="button"
                aria-label="Close create channel"
                onClick={() => setShowCreateChannel(false)}
                className="text-3xl font-light leading-none text-slate-600 transition hover:text-slate-900"
              >
                ×
              </button>
            </div>

            <div className="space-y-5">
              <label className="block">
                <span className="mb-2 block text-[18px] font-medium text-slate-800">Channel Name <span className="text-red-500">*</span></span>
                <input
                  type="text"
                  defaultValue="General"
                  className="h-[52px] w-full rounded-xl border border-slate-300 bg-[#f8f8f8] px-4 text-[18px] text-slate-700 outline-none transition focus:border-violet-500 focus:bg-white"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-[18px] font-medium text-slate-800">Description <span className="text-red-500">*</span></span>
                <textarea
                  rows={3}
                  defaultValue="Brief description of the community"
                  className="w-full resize-none rounded-xl border border-slate-300 bg-[#f8f8f8] px-4 py-3 text-[18px] text-slate-700 outline-none transition focus:border-violet-500 focus:bg-white"
                />
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowCreateChannel(false)}
                className="inline-flex h-[52px] items-center justify-center rounded-xl border border-slate-300 bg-white px-6 text-[18px] font-medium text-slate-700 transition hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => setShowCreateChannel(false)}
                className="inline-flex h-[52px] items-center justify-center rounded-xl bg-[#2d2a72] px-7 text-[18px] font-semibold text-white shadow-[0_10px_18px_rgba(45,42,114,0.18)] transition hover:bg-[#242264]"
              >
                Create Channel
              </button>
            </div>
          </div>
        </div>
      )}

      {manageMember && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/20 px-3 py-4">
          <div className="w-full max-w-[420px] rounded-[14px] border border-slate-200 bg-[#f4f4f4] p-4 shadow-[0_18px_50px_rgba(15,23,42,0.15)]">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-[32px] font-semibold tracking-[-0.05em] text-slate-900">Manage Member</h3>
              <button
                type="button"
                aria-label="Close member management"
                onClick={() => setManageMember(null)}
                className="text-3xl font-light leading-none text-slate-600 transition hover:text-slate-900"
              >
                ×
              </button>
            </div>

            <div className="mb-4 border-b border-slate-200 pb-4">
              <div className="flex items-center gap-3 rounded-xl">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f2e6ff] text-sm font-semibold text-violet-700">
                  {manageMember.initials}
                </div>
                <div className="min-w-0">
                  <div className="text-[18px] font-semibold text-slate-800">{manageMember.name}</div>
                  <div className="text-sm text-slate-500">{manageMember.email}</div>
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                className="flex h-[54px] w-full items-center justify-center rounded-xl border border-[#f6a466] bg-white text-[18px] font-semibold text-[#f08a38] transition hover:bg-orange-50"
              >
                Mute Member
              </button>
              <button
                type="button"
                className="flex h-[54px] w-full items-center justify-center rounded-xl bg-[#f39a52] text-[18px] font-semibold text-white transition hover:bg-[#e58c41]"
              >
                Suspend Member
              </button>
              <button
                type="button"
                className="flex h-[54px] w-full items-center justify-center rounded-xl bg-[#f75d5d] text-[18px] font-semibold text-white transition hover:bg-[#e64f4f]"
              >
                Remove from Community
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex min-h-[760px] w-full flex-col overflow-hidden xl:flex-row">
        <aside className="w-full border-b border-slate-200 bg-[#f7f8fb] p-3 sm:p-4 xl:w-[320px] xl:border-b-0 xl:border-r">
          <div className="mb-4">
            <h2 className="mb-4 text-[20px] font-semibold text-slate-800">Communities</h2>
            <label className="flex h-[42px] items-center gap-3 rounded-lg border border-slate-200 bg-white px-3 text-slate-500 shadow-sm">
              <Icon icon="mdi:magnify" className="size-4" />
              <input placeholder="Search communities..." className="w-full bg-transparent text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none" />
            </label>
          </div>

          <div className="space-y-2 pb-6">
            {communityList.map((community) => (
              <button
                key={community.name}
                type="button"
                className={`flex w-full items-start gap-3 rounded-xl border px-3 py-3 text-left transition ${
                  community.active ? "border-[#efe8ff] bg-[#f5f1ff] shadow-sm" : "border-transparent bg-transparent"
                }`}
              >
                <div className="mt-1 flex h-10 w-10 items-center justify-center text-2xl leading-none text-slate-700">
                  {community.emoji}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[18px] font-semibold text-slate-800">{community.name}</span>
                    {community.active && <span className="text-[10px] font-bold text-violet-700">#8</span>}
                  </div>
                  <div className="mt-2 flex items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1"><Icon icon="mdi:account-group" className="size-3.5" /> {community.members}</span>
                    <span className="inline-flex items-center gap-1"><Icon icon="mdi:message-text-outline" className="size-3.5" /> {community.channels}</span>
                  </div>
                  <span className="mt-2 inline-flex rounded-full bg-[#daf7e6] px-2.5 py-0.5 text-[11px] font-medium text-[#0d8a4d]">
                    Active
                  </span>
                </div>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowCreateCommunity(true)}
            className="mt-auto flex h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#2d2a72] text-base font-semibold text-white shadow-[0_8px_18px_rgba(45,42,114,0.18)] transition hover:bg-[#252264]"
          >
            <span className="text-lg leading-none text-white">✨</span>
            Create Communities
          </button>
        </aside>

        <main className="min-w-0 flex-1 bg-white p-3 sm:p-5 md:p-6">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2 text-[18px] font-semibold text-slate-900">
                <span className="inline-flex h-6 w-6 items-center justify-center text-[18px] leading-none text-slate-700">💻</span>
                Frontend Engineering
              </div>
              <p className="mt-1 text-sm text-slate-500">342 members • 8 channels</p>
            </div>
            <button type="button" aria-label="More" className="text-xl text-slate-500">⋮</button>
          </div>

          <div className="mb-4 flex gap-3 overflow-x-auto border-b border-slate-200 pb-2 text-sm font-medium text-slate-500 sm:gap-6">
            {[
              { label: "Overview", value: "overview", icon: "mdi:chart-line" },
              { label: "Channels", value: "channels", icon: "mdi:message-text-outline" },
              { label: "Members", value: "members", icon: "mdi:account-group" },
            ].map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setSelectedTab(tab.value as "overview" | "channels" | "members")}
                className={`flex items-center gap-2 border-b-2 pb-3 transition ${
                  selectedTab === tab.value ? "border-violet-700 text-violet-700" : "border-transparent"
                }`}
              >
                <Icon icon={tab.icon} className="size-4" />
                {tab.label}
              </button>
            ))}
          </div>

          {selectedTab === "overview" && (
            <div className="space-y-5 pt-2">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  { value: "342", label: "Total Members", note: "+12% this month", color: "text-violet-700", bg: "bg-violet-100" },
                  { value: "1,240", label: "Messages Today", note: "Active", color: "text-sky-700", bg: "bg-sky-100" },
                  { value: "8", label: "Active Channels", note: "All operational", color: "text-emerald-700", bg: "bg-emerald-100" },
                  { value: "3", label: "Flagged Messages", note: "Needs review", color: "text-rose-700", bg: "bg-rose-100" },
                ].map((item) => (
                  <div key={item.label} className="rounded-xl border border-slate-200 bg-[#f9fafb] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[24px] font-bold text-slate-900">{item.value}</div>
                        <div className="mt-1 text-xs text-slate-500">{item.label}</div>
                        <div className={`mt-2 text-[11px] font-medium ${item.color}`}>{item.note}</div>
                      </div>
                      <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${item.bg}`}>
                        <Icon icon={item.label === "Total Members" ? "mdi:account-group" : item.label === "Messages Today" ? "mdi:message-text-outline" : item.label === "Active Channels" ? "mdi:forum-outline" : "mdi:alert-circle-outline"} className="size-4" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-slate-200 bg-[#f9fafb] p-4">
                <h3 className="mb-3 text-lg font-semibold text-slate-800">Recent Activity</h3>
                <div className="space-y-3">
                  {activity.map((item) => (
                    <div key={`${item.name}-${item.time}`} className="flex items-center gap-3 rounded-lg bg-white px-3 py-2">
                      <div className={`flex h-9 w-9 items-center justify-center rounded-full text-[12px] font-bold ${getAvatarTone(item.name.length)}`}>
                        {item.initials}
                      </div>
                      <div className="flex-1">
                        <div className="text-sm font-medium text-slate-800">{item.name} <span className="font-normal text-slate-500">{item.action}</span></div>
                        <div className="text-xs text-slate-400">{item.time}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {selectedTab === "channels" && (
            <div className="space-y-4 pt-2">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h3 className="text-[18px] font-semibold text-slate-800">Channel Management</h3>
                <button type="button" onClick={() => setShowCreateChannel(true)} className="inline-flex items-center gap-2 rounded-xl bg-[#2d2a72] px-4 py-2 text-sm font-semibold text-white shadow-sm">
                  <span className="text-base leading-none text-white">＋</span>
                  Create Channel
                </button>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <div className="grid min-w-[780px] grid-cols-[1.7fr_0.8fr_0.8fr_0.8fr_0.5fr] gap-3 bg-[#f8fafc] px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  <span>Channel</span>
                  <span>Members</span>
                  <span>Messages</span>
                  <span>Status</span>
                  <span className="text-right">Actions</span>
                </div>

                {channelRows.map((row) => (
                  <div
                    key={row.name}
                    role="button"
                    tabIndex={0}
                    onClick={() => setActiveChannel(row.name)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setActiveChannel(row.name);
                      }
                    }}
                    className="grid min-w-[780px] cursor-pointer grid-cols-[1.7fr_0.8fr_0.8fr_0.8fr_0.5fr] items-center gap-3 border-t border-slate-200 px-4 py-3 outline-none transition hover:bg-slate-50 focus:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                        <span className="text-lg text-slate-500">#</span>
                        <span className="truncate">{row.name}</span>
                      </div>
                      <div className="mt-1 text-xs text-slate-500">{row.description}</div>
                    </div>
                    <span className="text-sm text-slate-700">{row.members}</span>
                    <span className="text-sm text-slate-700">{row.messages}</span>
                    <span className={`inline-flex w-fit rounded-full px-2.5 py-1 text-[11px] font-semibold ${row.active ? "bg-[#dff7e8] text-[#0c8d53]" : "bg-slate-200 text-slate-600"}`}>
                      {row.active ? "Active" : "Inactive"}
                    </span>
                    <div className="relative justify-self-end" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        aria-label={`Manage ${row.name}`}
                        onClick={() => setChannelMenuOpen(channelMenuOpen === row.name ? null : row.name)}
                        className="text-xl text-slate-500"
                      >
                        ⋮
                      </button>

                      {channelMenuOpen === row.name && (
                        <div className="absolute right-0 top-8 z-20 w-40 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                          <button type="button" className="block w-full rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100">
                            View
                          </button>
                          <button type="button" className="block w-full rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100">
                            Edit
                          </button>
                          <button type="button" className="block w-full rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100">
                            {row.active ? "Deactivate" : "Activate"}
                          </button>
                          <button type="button" className="block w-full rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50">
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {selectedTab === "members" && (
            <div className="space-y-5 pt-2">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h3 className="text-[18px] font-semibold text-slate-800">Communities Members</h3>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <label className="flex h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-slate-500">
                    <Icon icon="mdi:magnify" className="size-4" />
                    <input placeholder="Search members..." className="w-full bg-transparent text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none sm:w-[180px]" />
                  </label>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setMemberFilterOpen((open) => !open)}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600"
                    >
                      {memberFilter}
                      <Icon icon="mdi:chevron-down" className="size-4" />
                    </button>

                    {memberFilterOpen && (
                      <div className="absolute right-0 top-12 z-20 w-[170px] rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                        {['All Statuses', 'Active', 'Suspended'].map((status) => (
                          <button
                            key={status}
                            type="button"
                            onClick={() => {
                              setMemberFilter(status);
                              setMemberFilterOpen(false);
                            }}
                            className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm ${memberFilter === status ? 'bg-slate-100 font-medium text-slate-800' : 'text-slate-600 hover:bg-slate-50'}`}
                          >
                            {status}
                            {memberFilter === status && <span className="h-2 w-2 rounded-full bg-violet-600" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <div className="grid min-w-[760px] grid-cols-[2.2fr_1fr_1fr_1fr_1fr] gap-3 bg-[#f8fafc] px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  <span>Member</span>
                  <span>Join Date</span>
                  <span>Messages</span>
                  <span>Status</span>
                  <span className="text-right">Actions</span>
                </div>

                {memberRows.map((member, index) => (
                  <div key={member.email} className="grid min-w-[760px] grid-cols-[2.2fr_1fr_1fr_1fr_1fr] items-center gap-3 border-t border-slate-200 px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold ${getAvatarTone(index)}`}>
                        {member.initials}
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-slate-800">{member.name}</div>
                        <div className="text-xs text-slate-500">{member.email}</div>
                      </div>
                    </div>
                    <span className="text-sm text-slate-700">{member.joined}</span>
                    <span className="text-sm text-slate-700">{member.messages}</span>
                    <span className={`inline-flex w-fit rounded-full px-2.5 py-1 text-[11px] font-semibold ${member.status === "active" ? "bg-[#dff7e8] text-[#0c8d53]" : "bg-[#ffe5e5] text-[#bf2b2b]"}`}>
                      {member.status}
                    </span>
                    <button
                      type="button"
                      onClick={() => setManageMember({ initials: member.initials, name: member.name, email: member.email })}
                      className="justify-self-end rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-violet-700"
                    >
                      Manage
                    </button>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-[#f0e9ba] bg-[#fffaf0] px-4 py-3 text-sm font-semibold text-[#976500]">
                Pending Reviews
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <div className="grid min-w-[760px] grid-cols-[2.2fr_1.2fr_1.3fr_1.3fr] gap-3 bg-[#f8fafc] px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  <span>Member</span>
                  <span>Request Sent</span>
                  <span>Program</span>
                  <span>Actions</span>
                </div>

                {pendingRows.map((member, index) => (
                  <div key={`${member.email}-${member.request}`} className="grid min-w-[760px] grid-cols-[2.2fr_1.2fr_1.3fr_1.3fr] items-center gap-3 border-t border-slate-200 px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold ${getAvatarTone(index)}`}>
                        {member.initials}
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-slate-800">{member.name}</div>
                        <div className="text-xs text-slate-500">{member.email}</div>
                      </div>
                    </div>
                    <span className="text-sm text-slate-700">{member.request}</span>
                    <span className="text-sm text-slate-700">{member.program}</span>
                    <div className="flex items-center gap-2">
                      <button type="button" className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-600">
                        <span className="text-sm leading-none">✕</span> Reject
                      </button>
                      <button type="button" className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-600">
                        <span className="text-sm leading-none">✓</span> Approve
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
