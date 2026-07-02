"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useSignUp } from "@clerk/nextjs/legacy";
import { useRouter } from "next/navigation";
import "../auth.css";

const OTP_LENGTH = 6;

export default function TwoFactorPage() {
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [verified, setVerified] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [countdown, setCountdown] = useState(30);
  const [canResend, setCanResend] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const router = useRouter();

  const { isLoaded, signUp, setActive } = useSignUp();

  useEffect(() => {
    if (countdown <= 0) { setCanResend(true); return; }
    const id = window.setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => window.clearTimeout(id);
  }, [countdown]);

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const next = [...otp];
    next[index] = value.slice(-1);
    setOtp(next);
    setError("");
    if (value && index < OTP_LENGTH - 1) inputRefs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) inputRefs.current[index - 1]?.focus();
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (!text) return;
    e.preventDefault();
    const next = [...otp];
    text.split("").forEach((ch, i) => { next[i] = ch; });
    setOtp(next);
    inputRefs.current[Math.min(text.length, OTP_LENGTH - 1)]?.focus();
  };

  const handleVerify = async () => {
    const code = otp.join("");
    if (code.length < OTP_LENGTH) { setError("Please enter all 6 digits."); return; }
    setLoading(true);
    setError("");

    if (!isLoaded) {
      setLoading(false);
      return;
    }

    try {
      const completeSignUp = await signUp.attemptEmailAddressVerification({
        code,
      });

      if (completeSignUp.status === "complete") {
        await setActive({ session: completeSignUp.createdSessionId });
        setVerified(true);
        // Automatically redirect after a short delay or let them click
        setTimeout(() => {
          router.push("/dashboard");
        }, 1500);
      } else {
        setError("Verification was not completed. Please try again.");
      }
    } catch (err: any) {
      setError(err.errors?.[0]?.message || "Incorrect code. Please try again.");
      setOtp(Array(OTP_LENGTH).fill(""));
      inputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!isLoaded) return;
    setCanResend(false);
    setCountdown(30);
    setOtp(Array(OTP_LENGTH).fill(""));
    setError("");

    try {
      await signUp.prepareEmailAddressVerification({
        strategy: "email_code",
      });
      inputRefs.current[0]?.focus();
    } catch (err: any) {
      setError(err.errors?.[0]?.message || "Failed to resend code.");
      setCanResend(true);
    }
  };

  const isComplete = otp.every(Boolean);

  return (
    <div className="relative h-screen w-full overflow-hidden flex">
      <div className="login-orbs">
        <div className="login-orb-green" />
        <div className="login-orb-coral" />
      </div>

      <section className="login-panel flex flex-1">
        <div className="login-card">

          {verified ? (
            <div className="text-center">
              <div className="auth-success-icon">
                <svg className="h-6 w-6 text-[var(--primary)]" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-[var(--on-surface)]">Identity verified</h2>
              <p className="mt-2 text-xs text-[var(--on-surface-muted)] leading-relaxed">
                You're all set. Redirecting to your workspace…
              </p>
              <div className="mt-6">
                <a href="/dashboard" className="login-btn-submit">
                  Go to workspace
                  <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                  </svg>
                </a>
              </div>
            </div>
          ) : (
            <>
              <div className="flex justify-center mb-5">
                <div className="auth-success-icon">
                  <svg className="h-6 w-6 text-[var(--primary)]" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
                  </svg>
                </div>
              </div>

              <div className="mb-6 text-center">
                <h2 className="text-2xl font-bold leading-tight tracking-tight text-[var(--on-surface)]">
                  Two-factor verification
                </h2>
                <p className="mt-1.5 text-xs text-[var(--on-surface-muted)] leading-relaxed">
                  Enter the 6-digit code sent to your email{" "}
                  <span className="font-semibold text-[var(--on-surface)]">
                    {signUp?.emailAddress || "your registered email"}
                  </span>
                </p>
              </div>

              <div className="auth-otp-grid" onPaste={handlePaste}>
                {otp.map((digit, i) => (
                  <input
                    key={i}
                    ref={(el) => { inputRefs.current[i] = el; }}
                    id={`otp-${i}`}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleChange(i, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(i, e)}
                    aria-label={`Digit ${i + 1}`}
                    className={`auth-otp-input ${digit ? "filled" : ""}`}
                  />
                ))}
              </div>

              {error && <p className="mb-3 text-center text-[11px] font-medium text-red-500">{error}</p>}

              <button id="2fa-verify" type="button" onClick={handleVerify}
                disabled={!isComplete || loading} className="login-btn-submit"
                style={{ opacity: isComplete && !loading ? 1 : 0.5 }}>
                {loading ? (
                  <>
                    <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Verifying…
                  </>
                ) : (
                  <>
                    Verify code
                    <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                    </svg>
                  </>
                )}
              </button>

              <p className="mt-5 text-center text-[11px] text-[var(--on-surface-muted)]">
                Didn't receive a code?{" "}
                {canResend
                  ? <button type="button" onClick={handleResend} className="auth-btn-ghost text-[11px]">Resend now</button>
                  : <span className="font-medium">Resend in <span className="tabular-nums font-bold text-[var(--primary)]">{countdown}s</span></span>
                }
              </p>

              <div className="mt-4 text-center">
                <a href="/sign-in" className="auth-back-link" style={{ justifyContent: "center", marginBottom: 0 }}>
                  <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
                  </svg>
                  Back to Sign In
                </a>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}

