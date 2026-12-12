"use client";

import React, { useState, useEffect } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import { useAccount, type AuthModalTab } from "@/contexts/AccountContext";

interface LightLoginProps {
  mode: "signin" | "signup" | "forgot";
  onModeChange: (next: AuthModalTab) => void;
  onSuccess?: () => void;
}

export const LightLogin: React.FC<LightLoginProps> = ({
  mode,
  onModeChange,
  onSuccess,
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { signIn, signUp, signInWithOAuth, resetPassword } = useAccount();

  useEffect(() => {
    setError("");
    setNotice("");
  }, [mode]);

  const isSignUp = mode === "signup";
  const isForgot = mode === "forgot";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");

    if (!email.trim() || !email.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }

    if (isForgot) {
      setSubmitting(true);
      const res = await resetPassword(email);
      setSubmitting(false);
      if (res.error) setError(res.error);
      if (res.message) setNotice(res.message);
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);
    const res = isSignUp
      ? await signUp(name || email.split("@")[0], email, password)
      : await signIn(email, password);
    setSubmitting(false);

    if (res.error) {
      setError(res.error);
      return;
    }
    if (res.message) {
      setNotice(res.message);
      return;
    }
    onSuccess?.();
  };

  const handleOAuth = async (provider: "google" | "github") => {
    setError("");
    setNotice("");
    setSubmitting(true);
    const res = await signInWithOAuth(provider);
    setSubmitting(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    onSuccess?.();
  };

  return (
    <div className="relative p-7 sm:p-8">
      <div className="absolute top-0 left-0 right-0 h-44 bg-gradient-to-b from-teal-100/70 via-teal-50/40 to-transparent opacity-70 blur-2xl -mt-16 pointer-events-none" />

      <div className="relative">
        <div className="flex flex-col items-center mb-7">
          <div className="bg-white p-3.5 rounded-2xl shadow-md mb-5 border border-slate-200/80">
            <BrandLogo variant="icon" height={40} />
          </div>
          <h2 className="text-2xl font-bold tracking-[-0.03em] text-slate-950 text-center">
            {isForgot
              ? "Reset Password"
              : isSignUp
              ? "Create Account"
              : "Welcome Back"}
          </h2>
          <p className="text-center text-slate-500 mt-1.5 text-sm">
            {isForgot
              ? "We'll send a reset link to your email"
              : isSignUp
              ? "Start free on web · Upgrade to Pro via the App Store"
              : "Sign in to continue to Statecraft"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignUp && (
            <div className="space-y-1.5">
              <label
                htmlFor="auth-name"
                className="text-xs font-semibold text-slate-700"
              >
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="bg-slate-50 border border-slate-200 text-slate-950 placeholder:text-slate-400 h-11 rounded-xl focus-visible:ring-2 focus-visible:ring-teal-600/30 focus:border-teal-700 w-full px-3.5 py-2 text-sm focus-visible:outline-none transition-colors"
                placeholder="Ada Lovelace"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="auth-email"
              className="text-xs font-semibold text-slate-700"
            >
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="bg-slate-50 border border-slate-200 text-slate-950 placeholder:text-slate-400 h-11 rounded-xl focus-visible:ring-2 focus-visible:ring-teal-600/30 focus:border-teal-700 w-full px-3.5 py-2 text-sm focus-visible:outline-none transition-colors"
              placeholder="you@university.edu"
              required
            />
          </div>

          {!isForgot && (
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label
                  htmlFor="auth-password"
                  className="text-xs font-semibold text-slate-700"
                >
                  Password
                </label>
                {!isSignUp && (
                  <button
                    type="button"
                    onClick={() => onModeChange("forgot")}
                    className="text-xs font-medium text-teal-700 hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={isSignUp ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-slate-50 border border-slate-200 text-slate-950 placeholder:text-slate-400 pr-16 h-11 rounded-xl focus-visible:ring-2 focus-visible:ring-teal-600/30 focus:border-teal-700 w-full px-3.5 py-2 text-sm focus-visible:outline-none transition-colors"
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-teal-700 hover:bg-slate-100 inline-flex items-center justify-center rounded-lg text-xs font-semibold transition-colors h-8 px-2.5"
                  onClick={() => setShowPassword((v) => !v)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>
          )}

          {error && (
            <p className="text-xs font-medium text-rose-600 bg-rose-50 border border-rose-200/70 rounded-xl px-3 py-2">
              {error}
            </p>
          )}
          {notice && (
            <p className="text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200/70 rounded-xl px-3 py-2">
              {notice}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-full bg-slate-950 hover:bg-slate-800 disabled:opacity-60 text-white font-semibold transition-colors text-sm"
          >
            {submitting
              ? "Please wait…"
              : isForgot
              ? "Send Reset Link"
              : isSignUp
              ? "Create Free Account"
              : "Sign In"}
          </button>

          {!isForgot && (
            <>
              <div className="flex items-center my-3">
                <div className="flex-1 h-px bg-slate-200" />
                <span className="px-3 text-xs font-medium text-slate-400">
                  or continue with
                </span>
                <div className="flex-1 h-px bg-slate-200" />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleOAuth("google")}
                  className="h-11 bg-white border border-slate-200 text-slate-800 hover:bg-slate-50 rounded-full flex items-center justify-center gap-2 text-sm font-semibold transition-colors disabled:opacity-60"
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                  </svg>
                  <span>Google</span>
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleOAuth("github")}
                  className="h-11 bg-white border border-slate-200 text-slate-800 hover:bg-slate-50 rounded-full flex items-center justify-center gap-2 text-sm font-semibold transition-colors disabled:opacity-60"
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.6.113.82-.26.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.386-1.332-1.755-1.332-1.755-1.087-.744.084-.729.084-.729 1.205.085 1.84 1.236 1.84 1.236 1.07 1.835 2.809 1.305 3.493.997.108-.776.42-1.305.763-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 21.795 24 17.295 24 12c0-6.627-5.373-12-12-12z" />
                  </svg>
                  <span>GitHub</span>
                </button>
              </div>
            </>
          )}
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-slate-500">
            {isForgot ? (
              <>
                Remembered your password?{" "}
                <button
                  type="button"
                  onClick={() => onModeChange("signin")}
                  className="text-teal-700 hover:underline font-semibold"
                >
                  Back to Sign in
                </button>
              </>
            ) : isSignUp ? (
              <>
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => onModeChange("signin")}
                  className="text-teal-700 hover:underline font-semibold"
                >
                  Sign in
                </button>
              </>
            ) : (
              <>
                Don&apos;t have an account?{" "}
                <button
                  type="button"
                  onClick={() => onModeChange("signup")}
                  className="text-teal-700 hover:underline font-semibold"
                >
                  Sign up
                </button>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
};

export default LightLogin;
