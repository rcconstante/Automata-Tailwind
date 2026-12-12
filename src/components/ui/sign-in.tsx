"use client";

import React, { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { BrandLogo } from "@/components/BrandLogo";
import { useAccount } from "@/contexts/AccountContext";

export const LightLogin = () => {
  const [searchParams] = useSearchParams();
  const initialSignUp = searchParams.get("mode") === "signup";
  const [isSignUp, setIsSignUp] = useState(initialSignUp);
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const navigate = useNavigate();
  const { signIn, signUp } = useAccount();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    setError("");
    if (isSignUp) {
      signUp(name || email.split("@")[0], email);
    } else {
      signIn(email);
    }
    navigate("/simulator");
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 dark:from-slate-950 dark:to-slate-900 p-4">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-xl overflow-hidden border border-gray-100 dark:border-slate-800 relative">
        <div className="absolute top-0 left-0 right-0 h-48 bg-gradient-to-b from-teal-100 via-teal-50 to-transparent dark:from-teal-950/60 dark:via-teal-950/20 opacity-50 blur-3xl -mt-20 pointer-events-none" />
        <div className="p-8 relative">
          <div className="flex flex-col items-center mb-8">
            <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-lg mb-6 border border-gray-100 dark:border-slate-700">
              <BrandLogo variant="icon" height={44} />
            </div>
            <div className="p-0">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white text-center">
                {isSignUp ? "Create Account" : "Welcome Back"}
              </h2>
              <p className="text-center text-gray-500 dark:text-slate-400 mt-2 text-sm">
                {isSignUp
                  ? "Start free on web · Upgrade to Pro via the App Store"
                  : "Sign in to continue to Statecraft"}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 p-0">
            {isSignUp && (
              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700 dark:text-slate-300">
                  Full Name
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white placeholder:text-gray-400 h-12 rounded-lg focus-visible:ring-2 focus-visible:ring-teal-500/50 focus:border-teal-600 w-full px-3 py-2 text-sm focus-visible:outline-none"
                  placeholder="Enter your name"
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700 dark:text-slate-300">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white placeholder:text-gray-400 h-12 rounded-lg focus-visible:ring-2 focus-visible:ring-teal-500/50 focus:border-teal-600 w-full px-3 py-2 text-sm focus-visible:outline-none"
                placeholder="Enter your email"
                required
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label className="text-sm font-medium text-gray-700 dark:text-slate-300">
                  Password
                </label>
                {!isSignUp && (
                  <button
                    type="button"
                    onClick={() => setError("Password reset is sent to your account email.")}
                    className="text-xs text-teal-700 dark:text-teal-400 hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white pr-14 h-12 rounded-lg focus-visible:ring-2 focus-visible:ring-teal-500/50 focus:border-teal-600 w-full px-3 py-2 text-sm focus-visible:outline-none"
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  className="absolute right-1 top-1/2 -translate-y-1/2 text-gray-400 hover:text-teal-700 dark:hover:text-teal-400 hover:bg-gray-100 dark:hover:bg-slate-700 inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors h-9 px-3"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}

            <button
              type="submit"
              className="w-full h-12 bg-gradient-to-t from-teal-700 via-teal-600 to-teal-500 hover:from-teal-800 hover:via-teal-700 hover:to-teal-600 text-white font-medium rounded-lg transition-all duration-200 shadow-sm hover:shadow-md active:scale-[0.98] inline-flex items-center justify-center whitespace-nowrap text-sm"
            >
              {isSignUp ? "Sign Up" : "Sign In"}
            </button>

            <div className="flex items-center my-4">
              <div className="flex-1 h-px bg-gray-200 dark:bg-slate-800" />
              <span className="px-4 text-sm text-gray-400">or continue with</span>
              <div className="flex-1 h-px bg-gray-200 dark:bg-slate-800" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  signIn("user@gmail.com");
                  navigate("/simulator");
                }}
                className="h-12 bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-700 rounded-lg flex items-center justify-center gap-2 border text-sm font-medium transition-colors"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                </svg>
                <span className="whitespace-nowrap">Google</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  signIn("dev@github.com");
                  navigate("/simulator");
                }}
                className="h-12 bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-700 rounded-lg flex items-center justify-center gap-2 border text-sm font-medium transition-colors"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.6.113.82-.26.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.386-1.332-1.755-1.332-1.755-1.087-.744.084-.729.084-.729 1.205.085 1.84 1.236 1.84 1.236 1.07 1.835 2.809 1.305 3.493.997.108-.776.42-1.305.763-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 21.795 24 17.295 24 12c0-6.627-5.373-12-12-12z" />
                </svg>
                <span className="whitespace-nowrap">GitHub</span>
              </button>
            </div>
          </form>

          <div className="p-0 mt-6">
            <p className="text-sm text-center text-gray-500 dark:text-slate-400 w-full">
              {isSignUp ? "Already have an account? " : "Don't have an account? "}
              <button
                type="button"
                onClick={() => {
                  setIsSignUp((v) => !v);
                  setError("");
                }}
                className="text-teal-700 dark:text-teal-400 hover:underline font-medium"
              >
                {isSignUp ? "Sign in" : "Sign up"}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LightLogin;
