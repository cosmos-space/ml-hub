"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";

function VerifyEmailContent() {
  const params = useSearchParams();
  const router = useRouter();
  const [status, setStatus] = useState<"pending" | "success" | "error">(
    "pending"
  );
  const [message, setMessage] = useState<string>("Verifying...");

  useEffect(() => {
    const token = params.get("token");
    if (!token) {
      setStatus("error");
      setMessage("Missing verification token.");
      return;
    }

    const verify = async () => {
      try {
        const res = await fetch(`/api/auth/verify-email?token=${encodeURIComponent(token)}`);
        const data = await res.json();
        if (!res.ok) {
          setStatus("error");
          setMessage(data.error || "Verification failed.");
        } else {
          setStatus("success");
          setMessage("Email verified! You can now log in to your ML Hub account.");
          setTimeout(() => router.push("/auth"), 2000);
        }
      } catch {
        setStatus("error");
        setMessage("Verification failed.");
      }
    };

    verify();
  }, [params, router]);

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "var(--bg-main)",
        color: "#e5e7eb",
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      <div
        style={{
          padding: "1.5rem 2rem",
          borderRadius: "1rem",
          border: "1px solid rgba(148,163,184,0.4)",
          background: "var(--bg-card)",
          maxWidth: 420,
        }}
      >
        <h1
          style={{
            fontSize: "1.5rem",
            fontWeight: 700,
            marginBottom: "0.75rem",
          }}
        >
          Email verification
        </h1>
        <p
          style={{
            fontSize: 14,
            color: status === "error" ? "#fca5a5" : "#cbd5f5",
          }}
        >
          {message}
        </p>
      </div>
    </main>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={
      <main
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "var(--bg-main)",
          color: "#e5e7eb",
          fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
        }}
      >
        <div
          style={{
            padding: "1.5rem 2rem",
            borderRadius: "1rem",
            border: "1px solid rgba(148,163,184,0.4)",
            background: "var(--bg-card)",
            maxWidth: 420,
          }}
        >
          <p style={{ fontSize: 14, color: "#cbd5f5" }}>Loading...</p>
        </div>
      </main>
    }>
      <VerifyEmailContent />
    </Suspense>
  );
}
