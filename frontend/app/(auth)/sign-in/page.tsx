"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSignIn } from "@clerk/nextjs/legacy";
import Silk from "../../components/auth/Silk";
import "../auth.css";

export default function SignInPage() {
  const [silkReady, setSilkReady] = useState(false);
  const [minDelayDone, setMinDelayDone] = useState(false);
  const showLoader = !(silkReady && minDelayDone);
  const router = useRouter();

  const { isLoaded, signIn, setActive } = useSignIn();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleSilkReady = useCallback(() => setSilkReady(true), []);

  useEffect(() => {
    const timer = window.setTimeout(() => setMinDelayDone(true), 2000);
    return () => window.clearTimeout(timer);
  }, []);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoaded) return;
    setLoading(true);
    setError("");

    try {
      const result = await signIn.create({
        identifier: email,
        password,
      });

      if (result.status === "complete") {
        await setActive({ session: result.createdSessionId });
        router.push("/dashboard");
      } else {
        setError("Sign in process incomplete or requires 2FA.");
      }
    } catch (err: any) {
      const code = err.errors?.[0]?.code;
      if (code === "strategy_for_user_invalid") {
        setError("This account is linked with Google. Please use 'Continue with Google'.");
      } else if (code === "form_password_incorrect") {
        setError("Invalid email or password. (If you registered via Google, please click 'Continue with Google')");
      } else {
        setError(err.errors?.[0]?.message || "Invalid email or password.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (!isLoaded) return;
    setError("");
    setGoogleLoading(true);
    try {
      await signIn.authenticateWithRedirect({
        strategy: "oauth_google",
        redirectUrl: `${window.location.origin}/sso-callback?flow=signin`,
        redirectUrlComplete: `${window.location.origin}/dashboard`,
      });
    } catch (err: any) {
      setError(err.errors?.[0]?.message || "Google authentication failed.");
      setGoogleLoading(false);
    }
  };

  return (
    <div className="relative h-screen w-full overflow-hidden">

      {/* Loading overlay */}
      <div className={`login-overlay ${showLoader ? "opacity-100" : "opacity-0 pointer-events-none"}`}>
        <div className="logo-glow relative h-20 w-20">
          <Image src="/logo.png" alt="Neural Hub" fill className="object-contain" />
        </div>
        <p className="mt-5 text-xs font-semibold tracking-[0.2em] uppercase opacity-70">
          Neural Hub
        </p>
      </div>

      {/* Main layout */}
      <div className={`flex h-full w-full transition-opacity duration-700 ease-in-out ${showLoader ? "opacity-0 pointer-events-none" : "opacity-100"}`}>

        {/* LEFT — Silk panel */}
        <section className="relative hidden md:flex h-full w-[52%] shrink-0">
          <div className="login-silk-card relative">
            <Silk speed={5} scale={1} color="#2D4B41" noiseIntensity={1.5} rotation={0}
              className="w-full h-full" onReady={handleSilkReady} />

            {/* Centered Animated Logo */}
            <div className="absolute inset-0 flex items-center justify-center pb-48 pointer-events-none z-10">
              <div className="relative h-32 w-32 animate-pulse rounded-full bg-white/20 backdrop-blur-md p-6 shadow-[0_0_60px_rgba(255,255,255,0.2)] border border-white/30">
                <Image src="/logo.png" alt="Neural Hub" fill className="object-contain drop-shadow-[0_0_15px_rgba(255,255,255,0.5)] p-4" />
              </div>
            </div>

            <div className="login-silk-overlay items-center text-center z-20">
              <p className="login-eyebrow text-white/90 drop-shadow-md">Neural Hub · Clinical AI</p>
              <h1 className="text-3xl font-bold leading-tight text-white drop-shadow-lg">
                Your <span style={{ color: "#D37763" }}>superhuman</span><br />
                <span className="text-white">clinical team.</span>
              </h1>
              <p className="mt-3 text-sm leading-relaxed max-w-sm text-white drop-shadow-md font-medium">
                AI-powered agents that read, reason, and act on medical records — so your team doesn't have to.
              </p>
              <div className="mt-8 flex items-center justify-center gap-8">
                {[
                  { value: "99.9%", label: "Uptime" },
                  { value: "HIPAA", label: "Compliant" },
                  { value: "SOC 2", label: "Certified" },
                ].map(({ value, label }) => (
                  <div key={label} className="flex flex-col items-center bg-white/10 backdrop-blur-sm rounded-xl px-4 py-2 border border-white/10">
                    <span className="text-base font-bold" style={{ color: "#D37763" }}>{value}</span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-white/90 mt-0.5">{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT — Auth panel */}
        <section className="login-panel flex flex-1">
          <div className="login-orbs">
            <div className="login-orb-green" />
            <div className="login-orb-coral" />
          </div>

          <div className="login-card">

            {/* Heading */}
            <div className="mb-6">
              <h2 className="text-2xl text-center font-bold leading-tight tracking-tight text-[var(--on-surface)]">
                Welcome back
              </h2>
              <p className="mt-1.5 text-center font-medium text-xs text-[var(--on-surface-muted)] leading-relaxed">
                Sign in to your clinical workspace to continue.
              </p>
            </div>

            {/* Google SSO */}
            <button type="button" onClick={handleGoogleSignIn} disabled={googleLoading || loading} className="login-btn-google">
              {googleLoading ? (
                <>
                  <svg className="h-4 w-4 animate-spin shrink-0" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Redirecting...
                </>
              ) : (
                <>
                  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.38-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.85z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.85c.87-2.6 3.3-4.53 6.16-4.53z" />
                  </svg>
                  Continue with Google
                </>
              )}
            </button>

            {/* Divider */}
            <div className="login-divider">
              <div className="login-divider-line" />
              <span className="login-divider-text">or</span>
              <div className="login-divider-line" />
            </div>

            {/* Form */}
            <form onSubmit={handleSignIn} className="flex flex-col gap-3">

              {/* Email */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="signin-email" className="login-label">Email</label>
                <input id="signin-email" type="email" placeholder="example@gmail.com" required value={email} onChange={(e) => setEmail(e.target.value)} className="login-input" />
              </div>

              {/* Password */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="signin-password" className="login-label">Password</label>
                  <a href="/change-password" className="text-[10px] font-medium text-[var(--primary)] hover:underline">
                    Forgot?
                  </a>
                </div>
                <input id="signin-password" type="password" placeholder="••••••••" required value={password} onChange={(e) => setPassword(e.target.value)} className="login-input" />
              </div>

              {error && <p className="text-center text-[11px] font-medium text-red-500 mt-1">{error}</p>}

              {/* Submit */}
              <button id="signin-submit" type="submit" disabled={loading} className="login-btn-submit">
                {loading ? (
                  <>
                    <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Signing In...
                  </>
                ) : (
                  <>
                    Sign In
                    <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                    </svg>
                  </>
                )}
              </button>
            </form>

            {/* Footer */}
            <p className="mt-6 text-center text-[11px] text-[var(--on-surface-muted)]">
              Don&apos;t have an account?{" "}
              <a href="/sign-up" className="login-footer-link">Create one free</a>
            </p>

          </div>
        </section>
      </div>
    </div>
  );
}

