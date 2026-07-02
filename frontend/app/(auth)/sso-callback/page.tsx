"use client";

import { AuthenticateWithRedirectCallback } from "@clerk/nextjs";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import "../auth.css";

function CallbackContent() {
  const searchParams = useSearchParams();
  const flow = searchParams.get("flow");

  return (
    <>
      <div className="login-overlay opacity-100 flex flex-col items-center justify-center h-screen w-full bg-[var(--surface)] text-white">
        <div className="logo-glow relative h-20 w-20">
          <Image src="/logo.png" alt="Neural Hub" fill className="object-contain" />
        </div>
        <p className="mt-5 text-xs font-semibold text-[var(--on-surface)] tracking-[0.2em] uppercase opacity-70">
          Authenticating...
        </p>
      </div>
      <AuthenticateWithRedirectCallback
        signInUrl="/sign-in"
        signUpUrl="/sign-up"
        signInForceRedirectUrl="/dashboard"
        signUpForceRedirectUrl="/dashboard"
      />
    </>
  );
}

export default function SSOCallbackPage() {
  return (
    <div className="relative h-screen w-full overflow-hidden bg-[var(--surface)]">
      <Suspense fallback={
        <div className="flex h-screen w-full items-center justify-center bg-[var(--primary-dark)] text-white">
          <p className="text-xs font-semibold tracking-[0.2em] uppercase opacity-70">Authenticating...</p>
        </div>
      }>
        <CallbackContent />
      </Suspense>
    </div>
  );
}
