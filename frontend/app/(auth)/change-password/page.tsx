"use client";

import { useState, useEffect, useRef } from "react";
import { useSignIn } from "@clerk/nextjs/legacy";
import { useRouter } from "next/navigation";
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
  { label: "One special character (e.g. !@#$)", test: (pw: string) => /[^A-Za-z0-9]/.test(pw) },
];

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState<string[]>(Array(6).fill(""));
  const [newPw, setNewPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const [showNew, setShowNew] = useState(false);
  const [showConf, setShowConf] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { isLoaded, signIn, setActive } = useSignIn();
  const router = useRouter();

  const strength = getStrength(newPw);
  const strengthIndex = strength ? ["weak", "fair", "good", "strong"].indexOf(strength) + 1 : 0;
  const matchError = confirm && newPw !== confirm;
  const allReqMet = REQUIREMENTS.every(({ test }) => test(newPw));
  const isComplete = otp.every(Boolean);

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const next = [...otp];
    next[index] = value.slice(-1);
    setOtp(next);
    setErrors({});
    if (value && index < 5) inputRefs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) inputRefs.current[index - 1]?.focus();
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!text) return;
    e.preventDefault();
    const next = [...otp];
    text.split("").forEach((ch, i) => { next[i] = ch; });
    setOtp(next);
    inputRefs.current[Math.min(text.length, 5)]?.focus();
  };

  // Redirect after success
  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => router.push("/dashboard"), 2500);
      return () => clearTimeout(timer);
    }
  }, [success, router]);

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setErrors({ email: "Email is required." });
      return;
    }
    if (!isLoaded) return;
    setLoading(true);
    setErrors({});
    try {
      await signIn.create({
        strategy: "reset_password_email_code",
        identifier: email,
      });
      setStep(2);
    } catch (err: any) {
      setErrors({ email: err.errors?.[0]?.longMessage || "Failed to send verification code." });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = otp.join("");
    if (code.length < 6) {
      setErrors({ code: "Please enter all 6 digits." });
      return;
    }
    if (!isLoaded) return;
    setLoading(true);
    setErrors({});
    try {
      await signIn.attemptFirstFactor({
        strategy: "reset_password_email_code",
        code,
      });
      setStep(3);
    } catch (err: any) {
      setErrors({ code: err.errors?.[0]?.longMessage || "Invalid verification code." });
      setOtp(Array(6).fill(""));
      inputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!allReqMet) e.newPw = "Password does not meet requirements.";
    if (newPw !== confirm) e.confirm = "Passwords do not match.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    if (!isLoaded) return;
    setLoading(true);
    try {
      const result = await signIn.resetPassword({
        password: newPw,
      });
      if (result.status === "complete") {
        await setActive({ session: result.createdSessionId });
        setSuccess(true);
      } else {
        setErrors({ newPw: "Password reset incomplete." });
      }
    } catch (err: any) {
      setErrors({ newPw: err.errors?.[0]?.longMessage || "Failed to reset password." });
    } finally {
      setLoading(false);
    }
  };

  const EyeIcon = ({ show }: { show: boolean }) => show
    ? <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" /></svg>
    : <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>;

  return (
    <div className="relative min-h-screen w-full overflow-hidden flex">
      <div className="login-orbs">
        <div className="login-orb-green" />
        <div className="login-orb-coral" />
      </div>

      <section className="login-panel flex flex-1">
        <div className="login-card" style={{ maxWidth: "360px" }}>

          {success ? (
            <div className="text-center animate-in fade-in zoom-in duration-500">
              <div className="auth-success-icon">
                <svg className="h-6 w-6 text-[var(--primary)]" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-[var(--on-surface)]">Password reset complete</h2>
              <p className="mt-2 text-xs text-[var(--on-surface-muted)] leading-relaxed">
                Your password has been changed successfully. Redirecting you to the dashboard...
              </p>
              <div className="mt-6 flex justify-center">
                <svg className="h-6 w-6 animate-spin text-[var(--primary)]" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              </div>
            </div>
          ) : (
            <>
              <a href="/sign-in" className="auth-back-link">
                <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
                </svg>
                Back to Sign In
              </a>

              <div className="flex justify-center mt-10">
                <div className="auth-success-icon">
                  <svg className="h-6 w-6 text-[var(--primary)]" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                  </svg>
                </div>
              </div>

              {step === 1 && (
                <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                  <div className="mb-6 text-center">
                    <h2 className="text-2xl font-bold leading-tight tracking-tight text-[var(--on-surface)]">Reset password</h2>
                    <p className="mt-1.5 text-xs text-[var(--on-surface-muted)] leading-relaxed">
                      Enter your email address and we'll send you a verification code.
                    </p>
                  </div>

                  <form onSubmit={handleSendCode} className="flex flex-col gap-3" noValidate>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="fp-email" className="login-label">Email</label>
                      <input id="fp-email" type="email" placeholder="example@gmail.com" value={email}
                        onChange={(e) => { setEmail(e.target.value); setErrors((p) => ({ ...p, email: "" })); }}
                        className={`login-input ${errors.email ? "border-red-400" : ""}`} />
                      {errors.email && <p className="text-[10px] text-red-500">{errors.email}</p>}
                    </div>

                    <button id="fp-submit" type="submit" disabled={loading} className="login-btn-submit" style={{ marginTop: "0.5rem" }}>
                      {loading ? (
                        <>
                          <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                          </svg>
                          Sending code...
                        </>
                      ) : (
                        <>
                          Send code
                          <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                          </svg>
                        </>
                      )}
                    </button>
                  </form>
                </div>
              )}

              {step === 2 && (
                <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                  <div className="mb-6 text-center">
                    <h2 className="text-2xl font-bold leading-tight tracking-tight text-[var(--on-surface)]">Check your email</h2>
                    <p className="mt-1.5 text-xs text-[var(--on-surface-muted)] leading-relaxed">
                      We sent a verification code to <span className="font-semibold text-[var(--on-surface)]">{email}</span>.
                    </p>
                  </div>

                  <form onSubmit={handleVerifyCode} className="flex flex-col gap-3" noValidate>
                    <div className="flex flex-col gap-1.5">
                      <label className="login-label">Verification code</label>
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
                      {errors.code && <p className="text-[10px] text-red-500 text-center">{errors.code}</p>}
                    </div>

                    <button id="fp-verify" type="submit" disabled={loading || !isComplete} className="login-btn-submit" style={{ marginTop: "0.5rem", opacity: isComplete && !loading ? 1 : 0.5 }}>
                      {loading ? (
                        <>
                          <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                          </svg>
                          Verifying...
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

                    <button type="button" onClick={() => setStep(1)} className="mt-2 text-[10px] text-[var(--on-surface-muted)] hover:text-[var(--primary)] text-center transition-colors">
                      Didn't receive a code? Try again
                    </button>
                  </form>
                </div>
              )}

              {step === 3 && (
                <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                  <div className="mb-6 text-center">
                    <h2 className="text-2xl font-bold leading-tight tracking-tight text-[var(--on-surface)]">Set new password</h2>
                    <p className="mt-1.5 text-xs text-[var(--on-surface-muted)] leading-relaxed">
                      Choose a strong new password to secure your account.
                    </p>
                  </div>

                  <form onSubmit={handleSetPassword} className="flex flex-col gap-3" noValidate>
                    {/* New password */}
                    <div className="flex flex-col gap-1">
                      <label htmlFor="cp-new" className="login-label">New password</label>
                      <div className="auth-input-wrap">
                        <input id="cp-new" type={showNew ? "text" : "password"}
                          placeholder="Create a strong password" value={newPw}
                          onChange={(e) => { setNewPw(e.target.value); setErrors((p) => ({ ...p, newPw: "" })); }}
                          className={`login-input ${errors.newPw ? "border-red-400" : ""}`} />
                        <button type="button" className="auth-input-icon" onClick={() => setShowNew(!showNew)} aria-label="Toggle visibility">
                          <EyeIcon show={showNew} />
                        </button>
                      </div>
                      {errors.newPw && <p className="text-[10px] text-red-500">{errors.newPw}</p>}
                      {newPw && (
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
                      <div className="grid grid-cols-2 gap-x-3 gap-y-1" style={{ marginTop: "0.625rem" }}>
                        {REQUIREMENTS.map(({ label, test }) => (
                          <div key={label} className={`auth-req-item ${test(newPw) ? "met" : ""}`}>
                            {test(newPw)
                              ? <svg className="h-3 w-3 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" /></svg>
                              : <div className="auth-req-dot" />
                            }
                            {label}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Confirm */}
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="cp-confirm" className="login-label">Confirm new password</label>
                      <div className="auth-input-wrap">
                        <input id="cp-confirm" type={showConf ? "text" : "password"}
                          placeholder="Re-enter your new password" value={confirm}
                          onChange={(e) => { setConfirm(e.target.value); setErrors((p) => ({ ...p, confirm: "" })); }}
                          className={`login-input ${matchError || errors.confirm ? "border-red-400" : confirm && newPw === confirm ? "border-green-400" : ""}`} />
                        <button type="button" className="auth-input-icon" onClick={() => setShowConf(!showConf)} aria-label="Toggle visibility">
                          <EyeIcon show={showConf} />
                        </button>
                      </div>
                      {(matchError || errors.confirm) && <p className="text-[10px] text-red-500">{errors.confirm || "Passwords do not match"}</p>}
                      {confirm && newPw === confirm && !errors.confirm && (
                        <p className="text-[10px] text-green-500 flex items-center gap-1">
                          <svg className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" /></svg>
                          Passwords match
                        </p>
                      )}
                    </div>

                    {/* Submit */}
                    <button id="cp-submit" type="submit" disabled={loading} className="login-btn-submit" style={{ marginTop: "0.5rem" }}>
                      {loading ? (
                        <>
                          <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                          </svg>
                          Updating password…
                        </>
                      ) : (
                        <>
                          Set password
                          <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                          </svg>
                        </>
                      )}
                    </button>
                  </form>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
