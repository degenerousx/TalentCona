"use client";

import { useState } from "react";
import { RatingStarIcon } from "@/components/icons";
import { describeError } from "@/components/ui/States";
import { rateMentor, useUserMutation } from "../api";

/** The admin's 1–5 star rating of a mentor (PATCH …/rating), saved as soon as a star is clicked. */
export default function AdminRating({ mentorId, value, size = 22 }: { mentorId: string; value: number | null; size?: number }) {
  const rate = useUserMutation(rateMentor);
  const [hover, setHover] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Show the rating being saved straight away; the refreshed mentor confirms it.
  const shown = hover ?? (rate.isPending ? rate.variables?.rating : null) ?? value ?? 0;

  return (
    <div className="flex flex-col gap-1">
      <div role="radiogroup" aria-label="Admin rating" className="flex items-center gap-0.5" onMouseLeave={() => setHover(null)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} ${n === 1 ? "star" : "stars"}`}
            disabled={rate.isPending}
            className="cursor-pointer rounded p-0.5 disabled:cursor-wait"
            onMouseEnter={() => setHover(n)}
            onFocus={() => setHover(n)}
            onBlur={() => setHover(null)}
            onClick={async () => {
              setError(null);
              try {
                await rate.mutateAsync({ mentorId, rating: n });
              } catch (err) {
                setError(describeError(err).message);
              }
            }}
          >
            <RatingStarIcon size={size} on={n <= shown} />
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="text-xs text-danger">
          Couldn&apos;t save the rating: {error}
        </p>
      )}
    </div>
  );
}
