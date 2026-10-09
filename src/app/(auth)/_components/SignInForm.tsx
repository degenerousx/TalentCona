"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { EyeIcon, EyeSlashIcon, GoogleIcon } from "./icons";

// Values from the Figma frame (412:7781).
const field =
  "flex items-center rounded-md border border-[#f5f5f5] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition focus-within:border-[#c9c3f2] focus-within:shadow-[0_1px_2px_rgba(0,0,0,0.05),0_0_0_3px_rgba(48,42,145,0.08)]";
const input =
  "h-full min-w-0 flex-1 rounded-md bg-transparent px-4 text-[15px] leading-5 text-[#0f172a] outline-none placeholder:text-[#0f172a]/60";
const label = "h-[17px] text-sm leading-[17px] text-[#212121]";

export default function SignInForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="flex w-full flex-col items-center gap-6">
      <header className="flex w-full flex-col items-center gap-1.5 text-center">
        <h1 className="text-2xl leading-[1.3] font-semibold text-[#0b1026]">Welcome Back</h1>
        <p className="text-base leading-5 text-[#0f172a]">
          Sign in to your account to continue your journey with TalentCona.
        </p>
      </header>

      <form
        className="flex w-full flex-col gap-[22px] [@media(max-height:720px)]:gap-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          // Both fields are required and the email must be valid; the browser shows what's missing.
          if (!e.currentTarget.reportValidity()) return;
          // Until auth is wired up, any valid sign-in goes to the dashboard.
          router.push("/dashboard");
        }}
      >
        <div className="flex flex-col gap-[15px]">
          <label className={label} htmlFor="email">
            Email
          </label>
          <div className={`${field} h-[47px]`}>
            <input
              id="email"
              name="email"
              type="email"
              placeholder="Enter your email"
              autoComplete="email"
              required
              className={input}
            />
          </div>
        </div>

        <div className="flex flex-col gap-[15px]">
          <label className={label} htmlFor="password">
            Password
          </label>
          <div className={`${field} h-[52px]`}>
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              autoComplete="current-password"
              required
              className={`${input} font-[Segoe_UI,var(--font-outfit),sans-serif] text-base font-semibold tracking-[0.2em] text-[#616161] placeholder:text-[#616161]`}
            />
            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((v) => !v)}
              className="grid h-11 w-12 shrink-0 place-items-center text-[#616161]"
            >
              {showPassword ? <EyeIcon /> : <EyeSlashIcon />}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm leading-5 text-[#0b1026] select-none">
            <input type="checkbox" name="remember" className="peer sr-only" />
            <span
              aria-hidden
              className="grid size-4 place-items-center rounded-[4px] border border-[#f1f5f9] bg-[#f8fafc] shadow-[0_1px_2px_rgba(0,0,0,0.05)] peer-checked:border-brand peer-checked:bg-brand peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand after:hidden after:h-1 after:w-2 after:-translate-y-px after:rotate-[-45deg] after:border-0 after:border-b-[1.6px] after:border-l-[1.6px] after:border-solid after:border-white after:content-[''] peer-checked:after:block"
            />
            Remember me
          </label>
          <Link href="/forgot-password" className="py-2 text-sm leading-5 text-[#0b1026] hover:underline">
            Forgot password?
          </Link>
        </div>

        <div className="flex flex-col items-center gap-4">
          <button
            type="submit"
            className="h-12 w-full rounded-md bg-brand text-sm leading-5 font-semibold text-white transition-colors hover:bg-[#27227a]"
          >
            <span className="opacity-60">Sign In</span>
          </button>
          <p className="text-sm leading-5 text-[#0b1026]">
            Don&rsquo;t have an account?{" "}
            <Link href="#" className="text-brand hover:underline">
              Sign up
            </Link>
          </p>
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="h-px w-[147px] shrink bg-[#f1f5f9]" />
          <span className="text-base leading-5 text-[#0b1026]/60">Or</span>
          <span className="h-px w-[147px] shrink bg-[#f1f5f9]" />
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            className="flex h-14 w-[230px] items-center justify-center gap-3 rounded-[10px] border border-brand bg-white text-base leading-5 text-[#0b1026] transition-colors hover:bg-[#f7f6fe]"
          >
            <GoogleIcon />
            Google
          </button>
        </div>
      </form>
    </div>
  );
}
