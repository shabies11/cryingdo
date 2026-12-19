"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import styles from "./page.module.css";

type Mode = "login" | "signup";
type Availability = "idle" | "checking" | "available" | "taken" | "invalid";

type SignupValues = {
  first_name: string;
  last_name: string;
  username: string;
  email: string;
  password: string;
  password_confirmation: string;
  date_of_birth: string;
  gender: string;
  phone_number: string;
  terms_accepted: boolean;
  privacy_accepted: boolean;
  profile_picture?: File;
};

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

const initialSignup: SignupValues = {
  first_name: "",
  last_name: "",
  username: "",
  email: "",
  password: "",
  password_confirmation: "",
  date_of_birth: "",
  gender: "",
  phone_number: "",
  terms_accepted: false,
  privacy_accepted: false,
};

async function apiRequest(path: string, options: RequestInit = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(options.headers ?? {}),
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error?.message ?? "Something went wrong. Please try again.");
  }
  return payload;
}

export default function Home() {
  const [mode, setMode] = useState<Mode>("login");
  const [csrfToken, setCsrfToken] = useState("");
  const [loginValues, setLoginValues] = useState({ identifier: "", password: "" });
  const [signupValues, setSignupValues] = useState(initialSignup);
  const [usernameStatus, setUsernameStatus] = useState<Availability>("idle");
  const [emailStatus, setEmailStatus] = useState<Availability>("idle");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/api/v1/auth/csrf/`, { credentials: "include" })
      .then((response) => response.json())
      .then((payload) => setCsrfToken(payload.csrf_token ?? ""))
      .catch(() => setError("We could not prepare the secure form. Refresh and try again."));
  }, []);

  useEffect(() => {
    const value = signupValues.username.trim();
    if (mode !== "signup" || value.length < 3) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setUsernameStatus("checking");
      try {
        const response = await fetch(`${API_BASE}/api/v1/auth/availability/username/?value=${encodeURIComponent(value)}`, {
          credentials: "include",
          signal: controller.signal,
        });
        const payload = await response.json();
        setUsernameStatus(payload.available ? "available" : "taken");
      } catch (availabilityError) {
        if ((availabilityError as DOMException).name !== "AbortError") setUsernameStatus("idle");
      }
    }, 400);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [mode, signupValues.username]);

  useEffect(() => {
    const value = signupValues.email.trim();
    if (mode !== "signup" || !value.includes("@")) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setEmailStatus("checking");
      try {
        const response = await fetch(`${API_BASE}/api/v1/auth/availability/email/?value=${encodeURIComponent(value)}`, {
          credentials: "include",
          signal: controller.signal,
        });
        const payload = await response.json();
        setEmailStatus(payload.available ? "available" : "taken");
      } catch (availabilityError) {
        if ((availabilityError as DOMException).name !== "AbortError") setEmailStatus("idle");
      }
    }, 400);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [mode, signupValues.email]);

  const passwordHint = useMemo(() => {
    if (!signupValues.password) return "Use at least 12 characters.";
    if (signupValues.password.length < 12) return "Use at least 12 characters.";
    if (signupValues.password !== signupValues.password_confirmation) return "Passwords do not match yet.";
    return "Password is ready.";
  }, [signupValues.password, signupValues.password_confirmation]);

  const shownUsernameStatus = signupValues.username.trim().length < 3
    ? (signupValues.username.trim() ? "invalid" : "idle")
    : usernameStatus;
  const shownEmailStatus = !signupValues.email.includes("@")
    ? (signupValues.email ? "invalid" : "idle")
    : emailStatus;

  function switchMode(nextMode: Mode) {
    setMode(nextMode);
    setMessage("");
    setError("");
  }

  async function submitLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setError("");
    setMessage("");
    try {
      await apiRequest("/api/v1/auth/login/", {
        method: "POST",
        headers: { "X-CSRFToken": csrfToken },
        body: JSON.stringify(loginValues),
      });
      setMessage("You are signed in. Your journey space is ready.");
    } catch (submitError) {
      setError((submitError as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function submitSignup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setError("");
    setMessage("");
    const payload = new FormData();
    Object.entries(signupValues).forEach(([key, value]) => {
      if (key !== "profile_picture" && value !== undefined) payload.append(key, String(value));
    });
    if (signupValues.profile_picture) payload.append("profile_picture", signupValues.profile_picture);
    try {
      await apiRequest("/api/v1/auth/signup/", {
        method: "POST",
        headers: { "X-CSRFToken": csrfToken },
        body: payload,
      });
      setMessage("Your account was created. Check your email to verify it.");
      setSignupValues(initialSignup);
      setUsernameStatus("idle");
      setEmailStatus("idle");
    } catch (submitError) {
      setError((submitError as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.illustration} aria-label="Cryingdo introduction">
        <p className={styles.eyebrow}>CRYINGDO</p>
        <h1>Keep the whole story.</h1>
        <p className={styles.lede}>A quiet place for the journeys that shape you, one honest moment at a time.</p>
        <div className={styles.timeline} aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <p className={styles.caption}>Your next page starts here.</p>
      </section>

      <section className={styles.panel}>
        <div className={styles.card}>
          <div className={styles.heading}>
            <p className={styles.kicker}>{mode === "login" ? "Welcome back" : "Begin your journey"}</p>
            <h2>{mode === "login" ? "Sign in to Cryingdo" : "Create your account"}</h2>
            <p>{mode === "login" ? "Return to the moments you are building." : "Bring your story into one connected place."}</p>
          </div>

          <div className={styles.tabs} role="tablist" aria-label="Authentication">
            <button className={mode === "login" ? styles.activeTab : ""} onClick={() => switchMode("login")} role="tab" aria-selected={mode === "login"}>Sign in</button>
            <button className={mode === "signup" ? styles.activeTab : ""} onClick={() => switchMode("signup")} role="tab" aria-selected={mode === "signup"}>Sign up</button>
          </div>

          {message && <p className={styles.success} role="status">{message}</p>}
          {error && <p className={styles.error} role="alert">{error}</p>}

          {mode === "login" ? (
            <>
            <form onSubmit={submitLogin} className={styles.form}>
              <label>Username or email<input required value={loginValues.identifier} onChange={(event) => setLoginValues({ ...loginValues, identifier: event.target.value })} autoComplete="username" /></label>
              <label>Password<input required type="password" value={loginValues.password} onChange={(event) => setLoginValues({ ...loginValues, password: event.target.value })} autoComplete="current-password" /></label>
              <button className={styles.submit} disabled={isSubmitting}>{isSubmitting ? "Signing in…" : "Sign in"}</button>
              <Link className={styles.textButton} href="/reset-password">Forgot password?</Link>
            </form>
            </>
          ) : (
            <form onSubmit={submitSignup} className={styles.form}>
              <div className={styles.twoColumn}><label>First name<input required value={signupValues.first_name} onChange={(event) => setSignupValues({ ...signupValues, first_name: event.target.value })} autoComplete="given-name" /></label><label>Last name<input required value={signupValues.last_name} onChange={(event) => setSignupValues({ ...signupValues, last_name: event.target.value })} autoComplete="family-name" /></label></div>
              <label>Username<div className={styles.inputStatus}><input required minLength={3} maxLength={30} value={signupValues.username} onChange={(event) => setSignupValues({ ...signupValues, username: event.target.value })} autoComplete="username" />{shownUsernameStatus === "checking" && <small>Checking…</small>}{shownUsernameStatus === "available" && <small className={styles.good}>Available</small>}{shownUsernameStatus === "taken" && <small className={styles.bad}>Already taken</small>}</div></label>
              <label>Email address<div className={styles.inputStatus}><input required type="email" value={signupValues.email} onChange={(event) => setSignupValues({ ...signupValues, email: event.target.value })} autoComplete="email" />{shownEmailStatus === "checking" && <small>Checking…</small>}{shownEmailStatus === "available" && <small className={styles.good}>Available</small>}{shownEmailStatus === "taken" && <small className={styles.bad}>Already registered</small>}</div></label>
              <div className={styles.twoColumn}><label>Password<input required minLength={12} type="password" value={signupValues.password} onChange={(event) => setSignupValues({ ...signupValues, password: event.target.value })} autoComplete="new-password" /></label><label>Confirm password<input required minLength={12} type="password" value={signupValues.password_confirmation} onChange={(event) => setSignupValues({ ...signupValues, password_confirmation: event.target.value })} autoComplete="new-password" /></label></div>
              <p className={styles.hint}>{passwordHint}</p>
              <div className={styles.twoColumn}><label>Date of birth<input required type="date" value={signupValues.date_of_birth} onChange={(event) => setSignupValues({ ...signupValues, date_of_birth: event.target.value })} /></label><label>Gender<select required value={signupValues.gender} onChange={(event) => setSignupValues({ ...signupValues, gender: event.target.value })}><option value="">Choose one</option><option value="female">Female</option><option value="male">Male</option><option value="non_binary">Non-binary</option><option value="prefer_not_to_say">Prefer not to say</option><option value="other">Other</option></select></label></div>
              <label>Phone number<input required type="tel" placeholder="+923001234567" value={signupValues.phone_number} onChange={(event) => setSignupValues({ ...signupValues, phone_number: event.target.value })} autoComplete="tel" /></label>
              <label>Profile picture <span className={styles.optional}>(optional)</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setSignupValues({ ...signupValues, profile_picture: event.target.files?.[0] })} /></label>
              <label className={styles.checkbox}><input required type="checkbox" checked={signupValues.terms_accepted} onChange={(event) => setSignupValues({ ...signupValues, terms_accepted: event.target.checked })} />I agree to the terms of service.</label>
              <label className={styles.checkbox}><input required type="checkbox" checked={signupValues.privacy_accepted} onChange={(event) => setSignupValues({ ...signupValues, privacy_accepted: event.target.checked })} />I agree to the privacy policy.</label>
              <button className={styles.submit} disabled={isSubmitting}>{isSubmitting ? "Creating account…" : "Create account"}</button>
            </form>
          )}
        </div>
      </section>
    </main>
  );
}
