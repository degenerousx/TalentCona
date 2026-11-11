"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/cn";
import { useSubmitFeedback } from "./api";
import type { Session } from "./data";

/**
 * "How was the audio and video?" — 1 to 5 stars, sent as soon as one is picked,
 * then locked. The backend only takes feedback once the session is Completed,
 * which it decides by the clock (`endsAt` passed), so until then the stars are
 * locked and unlock by themselves at `endsAt`.
 */

const clockTime = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

export function RatingStars({ session }: { session: Session }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const feedback = useSubmitFeedback(session.id);
  const [ended, setEnded] = useState(() => new Date(session.endsAt).getTime() <= Date.now());

  useEffect(() => {
    if (ended) return;
    const left = new Date(session.endsAt).getTime() - Date.now();
    // setTimeout can't wait longer than ~24.8 days; nobody keeps this open that long.
    const t = setTimeout(() => setEnded(true), Math.max(0, Math.min(left, 2 ** 31 - 1)));
    return () => clearTimeout(t);
  }, [ended, session.endsAt]);

  // Sent once: the rating locks after it's saved.
  const locked = !ended || feedback.isPending || feedback.isSuccess;
  const shown = (!locked && hover) || rating;

  const rate = (n: number) => {
    setRating(n);
    // Cleared on failure so the same star can be picked again.
    feedback.mutate(n, { onError: () => setRating(0) });
  };

  return (
    <fieldset disabled={locked}>
      <legend className="mx-auto mb-4 text-lg leading-7 text-heading">How was the audio and video?</legend>
      <div className="flex justify-center gap-3" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className={locked ? "cursor-default" : "cursor-pointer"} onMouseEnter={() => setHover(n)}>
            <input
              type="radio"
              name={`call-quality-${session.id}`}
              value={n}
              checked={rating === n}
              onChange={() => rate(n)}
              className="peer sr-only"
            />
            <Star
              aria-hidden
              className={cn(
                "size-9 rounded peer-focus-visible:ring-2 peer-focus-visible:ring-primary",
                n <= shown ? "fill-amber-400 text-amber-400" : "text-gray-300",
                !ended && "opacity-50",
              )}
            />
            <span className="sr-only">
              {n} {n === 1 ? "star" : "stars"}
            </span>
          </label>
        ))}
      </div>
      <div className="mt-3 flex justify-between text-xs leading-4 text-slate-600">
        <span>Very bad</span>
        <span>Very good</span>
      </div>
      {!ended && (
        <p role="status" className="mt-3 text-sm leading-5 text-slate-600">
          You can rate the call once the session ends at {clockTime(session.endsAt)}. It will also be under Recent
          Sessions.
        </p>
      )}
      {feedback.isPending && (
        <p role="status" className="mt-3 text-sm leading-5 text-slate-600">
          Sending your rating…
        </p>
      )}
      {feedback.isSuccess && (
        <p role="status" className="mt-3 text-sm leading-5 text-success">
          Thanks for your feedback!
        </p>
      )}
      {feedback.error && (
        <p role="alert" className="mt-3 text-sm leading-5 text-[#d72836]">
          {feedback.error.message} Pick a rating to try again.
        </p>
      )}
    </fieldset>
  );
}
