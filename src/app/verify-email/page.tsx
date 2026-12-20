"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import styles from "../page.module.css";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export default function VerifyEmailPage() {
  const [token] = useState(() => typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("token") ?? "");
  const [status, setStatus] = useState("Verifying your email…");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) return;
    async function verify() {
      try {
        const csrfResponse = await fetch(`${API_BASE}/api/v1/auth/csrf/`, { credentials: "include" });
        const csrfPayload = await csrfResponse.json();
        const response = await fetch(`${API_BASE}/api/v1/auth/verify-email/`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json", "X-CSRFToken": csrfPayload.csrf_token ?? "" },
          body: JSON.stringify({ token }),
        });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error?.message ?? "This verification link is invalid or expired.");
        setStatus(payload.message ?? "Your email has been verified.");
      } catch (verificationError) {
        setStatus("");
        setError((verificationError as Error).message);
      }
    }
    verify();
  }, [token]);

  return <main className={styles.simplePage}><section className={styles.card}><Link className={styles.simpleBrand} href="/" aria-label="Cryingdo home"><BrandLogo height={40} priority /></Link><h1>Email verification</h1>{!token && <p className={styles.error}>This verification link is missing its token.</p>}{token && status && <p className={styles.success}>{status}</p>}{error && <p className={styles.error}>{error}</p>}<Link className={styles.submit} href="/">Return to sign in</Link></section></main>;
}
