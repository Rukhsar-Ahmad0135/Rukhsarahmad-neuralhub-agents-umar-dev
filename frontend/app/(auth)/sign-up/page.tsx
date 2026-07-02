"use client";

import Image from "next/image";
import { useCallback, useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useSignUp, useSignIn } from "@clerk/nextjs/legacy";
import Silk from "../../components/auth/Silk";
import "../auth.css";

type StrengthLevel = "weak" | "fair" | "good" | "strong" | null;

function getStrength(pw: string): StrengthLevel {
  if (!pw) return null;
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return (["weak", "fair", "good", "strong"] as StrengthLevel[])[score - 1] ?? "weak";
}

const REQUIREMENTS = [
  { label: "At least 8 characters", test: (pw: string) => pw.length >= 8 },
  { label: "One uppercase letter", test: (pw: string) => /[A-Z]/.test(pw) },
  { label: "One number", test: (pw: string) => /[0-9]/.test(pw) },
  { label: "One special character", test: (pw: string) => /[^A-Za-z0-9]/.test(pw) },
];

export default function SignUpPage() {
  const [silkReady, setSilkReady] = useState(false);
  const [minDelayDone, setMinDelayDone] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agree, setAgree] = useState(false);
  const showLoader = !(silkReady && minDelayDone);
  const router = useRouter();

  const { isLoaded: isSignUpLoaded, signUp, setActive } = useSignUp();
  const { isLoaded: isSignInLoaded, signIn } = useSignIn();
  const isLoaded = isSignUpLoaded && isSignInLoaded;
  const [step, setStep] = useState<1 | 2>(1);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [captchaVisible, setCaptchaVisible] = useState(false);
  const captchaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!captchaRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        // If height > 10px, it's the visible widget. Invisible CAPTCHA is 0px.
        setCaptchaVisible(entry.contentRect.height > 10);
      }
    });
    observer.observe(captchaRef.current);
    return () => observer.disconnect();
  }, [step]);

  const handleSilkReady = useCallback(() => setSilkReady(true), []);

  useEffect(() => {
    const t = window.setTimeout(() => setMinDelayDone(true), 2000);
    return () => window.clearTimeout(t);
  }, []);

  const strength = getStrength(password);
  const strengthIndex = strength ? ["weak", "fair", "good", "strong"].indexOf(strength) + 1 : 0;

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email) {
      setError("Please enter your email address.");
      return;
    }
    if (!emailRegex.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }
    setError("");
    setStep(2);
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoaded) return;

    if (!firstName.trim()) {
      setError("First name is required.");
      return;
    }
    if (!lastName.trim()) {
      setError("Last name is required.");
      return;
    }

    // Removed strict password requirements check as requested

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      await signUp.create({
        emailAddress: email,
        password,
        firstName,
        lastName,
      });

      // Prepare email verification OTP
      await signUp.prepareEmailAddressVerification({
        strategy: "email_code",
      });

      // Redirect to OTP verification page
      router.push("/2fa");
    } catch (err: any) {
      setError(err.errors?.[0]?.message || "Failed to create account.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    if (!isSignInLoaded) return;
    setError("");
    setGoogleLoading(true);
    try {
      await signIn.authenticateWithRedirect({
        strategy: "oauth_google",
        redirectUrl: `${window.location.origin}/sso-callback?flow=signup`,
        redirectUrlComplete: `${window.location.origin}/dashboard`,
      });
    } catch (err: any) {
      setError(err.errors?.[0]?.message || "Google registration failed.");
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
        <p className="mt-5 text-xs font-semibold tracking-[0.2em] uppercase opacity-70">Neural Hub</p>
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
              <div className="relative h-32 w-32 animate-pulse rounded-full bg-white/5 backdrop-blur-md p-6 shadow-[0_0_60px_rgba(255,255,255,0.1)] border border-white/10">
                <Image src="/logo.png" alt="Neural Hub" fill className="object-contain drop-shadow-[0_0_15px_rgba(255,255,255,0.5)] p-4" />
              </div>
            </div>

            <div className="login-silk-overlay items-center text-center z-20">
              <p className="login-eyebrow text-white/90 drop-shadow-md">Neural Hub · Clinical AI</p>
              <h1 className="text-3xl font-bold leading-tight text-white drop-shadow-lg">
                Join the future<br />
                <span className="text-white">of clinical care.</span>
              </h1>
              <p className="mt-3 text-sm leading-relaxed max-w-sm text-white drop-shadow-md font-medium">
                Set up your clinical workspace in under 2 minutes. No credit card required.
              </p>
              <div className="mt-8 flex items-center justify-center gap-8">
                {[{ value: "99.9%", label: "Uptime" }, { value: "HIPAA", label: "Compliant" }, { value: "SOC 2", label: "Certified" }].map(({ value, label }) => (
                  <div key={label} className="flex flex-col items-center bg-white/10 backdrop-blur-sm rounded-xl px-4 py-2 border border-white/10">
                    <span className="text-base font-bold" style={{ color: "#D37763" }}>{value}</span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-white/90 mt-0.5">{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT — Sign-up form */}
        <section className="login-panel flex flex-1">
          <div className="login-orbs">
            <div className="login-orb-green" />
            <div className="login-orb-coral" />
          </div>

          <div className="login-card">

            {/* Back link */}
            <a href="/sign-in" className="auth-back-link">
              <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
              </svg>
              Back to Sign In
            </a>

            {step === 1 ? (
              <>
                {/* Heading */}
                <div className="mb-6">
                  <h2 className="text-2xl font-bold leading-tight tracking-tight text-[var(--on-surface)]">
                    Create your account
                  </h2>
                  <p className="mt-1.5 text-xs text-[var(--on-surface-muted)] leading-relaxed">
                    Start for free. Join thousands of clinicians already using Neural Hub.
                  </p>
                </div>

                {/* Google SSO */}
                <button type="button" onClick={handleGoogleSignUp} disabled={googleLoading || loading} className="login-btn-google">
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
                      Sign up with Google
                    </>
                  )}
                </button>

                {/* Divider */}
                <div className="login-divider">
                  <div className="login-divider-line" />
                  <span className="login-divider-text">or with email</span>
                  <div className="login-divider-line" />
                </div>

                {/* Form Step 1 */}
                <form onSubmit={handleNextStep} className="flex flex-col gap-3">
                  {/* Email */}
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="signup-email" className="login-label">Email</label>
                    <input id="signup-email" type="email" placeholder="example@gmail.com" required value={email} onChange={(e) => setEmail(e.target.value)} className="login-input" />
                  </div>

                  {error && <p className="text-center text-[11px] font-medium text-red-500 mt-1">{error}</p>}

                  {/* Continue Button */}
                  <button id="signup-continue" type="submit" className="login-btn-submit">
                    Continue
                    <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                    </svg>
                  </button>
                </form>

                {/* Footer */}
                <p className="mt-6 text-center text-[11px] text-[var(--on-surface-muted)]">
                  Already have an account?{" "}
                  <a href="/sign-in" className="login-footer-link">Sign in</a>
                </p>
              </>
            ) : (
              <>
                {/* Heading */}
                <div className="mb-6">
                  <h2 className="text-2xl font-bold leading-tight tracking-tight text-[var(--on-surface)]">
                    Personal details
                  </h2>
                  <p className="mt-1.5 text-xs text-[var(--on-surface-muted)] leading-relaxed">
                    Provide your name and secure password to complete registration.
                  </p>
                </div>

                {/* Form Step 2 */}
                <form onSubmit={handleSignUp} className="flex flex-col gap-3">
                  {/* Name row */}
                  <div className="flex gap-2">
                    <div className="flex flex-col gap-1.5 flex-1">
                      <label htmlFor="signup-fname" className="login-label">First name</label>
                      <input id="signup-fname" type="text" placeholder="Jane" required value={firstName} onChange={(e) => setFirstName(e.target.value)} className="login-input" />
                    </div>
                    <div className="flex flex-col gap-1.5 flex-1">
                      <label htmlFor="signup-lname" className="login-label">Last name</label>
                      <input id="signup-lname" type="text" placeholder="Smith" required value={lastName} onChange={(e) => setLastName(e.target.value)} className="login-input" />
                    </div>
                  </div>

                  {/* Password */}
                  <div className="flex flex-col gap-1">
                    <label htmlFor="signup-password" className="login-label">Password</label>
                    <div className="auth-input-wrap">
                      <input
                        id="signup-password"
                        type={showPw ? "text" : "password"}
                        placeholder="Create a password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="login-input"
                      />
                      <button type="button" className="auth-input-icon" onClick={() => setShowPw(!showPw)} aria-label="Toggle password visibility">
                        {showPw
                          ? <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" /></svg>
                          : <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                        }
                      </button>
                    </div>

                    {/* Strength bar */}
                    {password && (
                      <>
                        <div className="auth-strength-bar">
                          {[1, 2, 3, 4].map((i) => (
                            <div key={i} className={`auth-strength-segment ${i <= strengthIndex ? `active-${strength}` : ""}`} />
                          ))}
                        </div>
                        <p className={`auth-strength-label ${strength}`}>
                          {{ weak: "Weak", fair: "Fair", good: "Good", strong: "Strong" }[strength!]}
                        </p>
                      </>
                    )}

                    <div className="auth-req-list">
                      {REQUIREMENTS.map(({ label, test }) => (
                        <div key={label} className={`auth-req-item ${test(password) ? "met" : ""}`}>
                          <div className="auth-req-dot" />
                          {label}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Confirm Password */}
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="signup-confirm-password" className="login-label">Confirm Password</label>
                    <input
                      id="signup-confirm-password"
                      type="password"
                      placeholder="Confirm your password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="login-input"
                    />
                  </div>

                  {/* Terms */}
                  <label className="flex items-start gap-2.5 cursor-pointer mt-1">
                    <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)}
                      className="mt-0.5 h-3.5 w-3.5 rounded accent-[var(--primary)] cursor-pointer" />
                    <span className="text-[10px] text-[var(--on-surface-muted)] leading-relaxed">
                      I agree to the{" "}
                      <a href="#" className="login-footer-link">Terms of Service</a> and{" "}
                      <a href="#" className="login-footer-link">Privacy Policy</a>
                    </span>
                  </label>

                  {error && <p className="text-center text-[11px] font-medium text-red-500 mt-1">{error}</p>}

                  {/* Clerk CAPTCHA Container */}
                  <div id="clerk-captcha" ref={captchaRef} className="flex justify-center w-full" />

                  {/* Submit */}
                  {!captchaVisible && (
                    <button id="signup-submit" type="submit" disabled={!agree || loading} className="login-btn-submit" style={{ opacity: agree ? 1 : 0.5 }}>
                      {loading ? (
                        <>
                          <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                          </svg>
                          Creating account...
                        </>
                      ) : (
                        <>
                          Create account
                          <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                          </svg>
                        </>
                      )}
                    </button>
                  )}

                </form>
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

