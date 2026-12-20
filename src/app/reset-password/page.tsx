"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import styles from "../page.module.css";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export default function ResetPasswordPage() {
  const [token] = useState(() => typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("token") ?? "");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (password !== confirmation) {
      setError("Passwords do not match.");
      return;
    }
    setIsSubmitting(true);
    try {
      const csrfResponse = await fetch(`${API_BASE}/api/v1/auth/csrf/`, { credentials: "include" });
      const csrfPayload = await csrfResponse.json();
      if (!token) {
        const requestResponse = await fetch(`${API_BASE}/api/v1/auth/password-reset/request/`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json", "X-CSRFToken": csrfPayload.csrf_token ?? "" },
          body: JSON.stringify({ identifier }),
        });
        const requestPayload = await requestResponse.json();
        if (!requestResponse.ok) throw new Error(requestPayload.error?.message ?? "Password reset request failed.");
        setMessage(requestPayload.message ?? "If the account exists, reset instructions will be sent.");
        return;
      }
      const response = await fetch(`${API_BASE}/api/v1/auth/password-reset/confirm/`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", "X-CSRFToken": csrfPayload.csrf_token ?? "" },
        body: JSON.stringify({ token, password }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error?.message ?? "Password reset failed.");
      setMessage(payload.message ?? "Password reset successfully.");
      setPassword("");
      setConfirmation("");
    } catch (submitError) {
      setError((submitError as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return <main className={styles.simplePage}><section className={styles.card}><Link className={styles.simpleBrand} href="/" aria-label="Cryingdo home"><BrandLogo height={40} priority /></Link><h1>Reset your password</h1><p className={styles.simpleCopy}>{token ? "Choose a new password with at least 12 characters." : "Enter your email and we will send reset instructions if an account exists."}</p>{message && <p className={styles.success}>{message}</p>}{error && <p className={styles.error}>{error}</p>}<form onSubmit={submit} className={styles.form}>{!token && <label>Email address<input required type="email" placeholder="you@example.com" value={identifier} onChange={(event) => setIdentifier(event.target.value)} autoComplete="email" /></label>}{token && <><label>New password<input required minLength={12} type="password" placeholder="At least 12 characters" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" /></label><label>Confirm password<input required minLength={12} type="password" placeholder="Type your password again" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} autoComplete="new-password" /></label></>}<button className={styles.submit} disabled={isSubmitting || (!token && !identifier)}>{isSubmitting ? "Saving…" : token ? "Set new password" : "Send reset instructions"}</button></form><Link className={styles.textButton} href="/">Return to sign in</Link></section></main>;
}
