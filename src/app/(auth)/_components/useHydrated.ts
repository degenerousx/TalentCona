import { useSyncExternalStore } from "react";

const noSubscribe = () => () => {};

/**
 * False in the server-rendered HTML, true once React has taken over the page.
 *
 * The auth forms disable their submit button until then. Clicked before the
 * JavaScript loads (slow connection, or the dev server compiling after idle),
 * a form is submitted by the browser itself instead of by our onSubmit — and
 * a GET submit puts every field, password included, in the URL. The forms
 * also use method="post" so that can't happen even if a submit gets through.
 */
export function useHydrated() {
  return useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );
}
