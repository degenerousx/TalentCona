// Mentor applications come from the API (../api.ts); only this helper is left here.

/** Up to three initials, e.g. "Dr. Sarah Martinez" → "DSM". */
export const applicantInitials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3)
    .map((p) => p[0].toUpperCase())
    .join("");
