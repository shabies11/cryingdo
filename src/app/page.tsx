"use client";

import { CSSProperties, FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { SignupWizard } from "@/components/auth/SignupWizard";
import authStyles from "@/components/auth/auth.module.css";
import { ApiError, apiRequest } from "@/lib/api";
import styles from "./page.module.css";

type Mode = "login" | "signup";

const MOMENTS = [
  { day: "Day 12", journey: "Learning to Run", mood: "Proud", text: "Today was difficult. I almost gave up, but I stayed and finished the climb.", progress: 3 },
  { day: "Day 3", journey: "Starting Therapy", mood: "Hopeful", text: "Said the hard thing out loud for the first time. It felt lighter after.", progress: 1 },
  { day: "Day 40", journey: "Cooking at Home", mood: "Calm", text: "Made my grandmother's recipe from memory. The kitchen smelled like home.", progress: 2 },
];

/* Decorative moments in the wall of posts behind the form card. */
const FLOATING_MOMENTS = [
  { day: "Day 7", journey: "Quitting Sugar", mood: "Determined", text: "Skipped dessert at the wedding. Nobody noticed, but I did.", progress: 1 },
  { day: "Day 21", journey: "Learning Guitar", mood: "Excited", text: "My fingers finally found the chord without looking.", progress: 2 },
  { day: "Day 5", journey: "Morning Walks", mood: "Peaceful", text: "Watched the sunrise before anyone else was awake.", progress: 0 },
  { day: "Day 60", journey: "A New City", mood: "Grateful", text: "Got lost on purpose and found a café I love.", progress: 3 },
  { day: "Day 14", journey: "Reading Again", mood: "Curious", text: "Finished my first book in two years, on the bus home.", progress: 2 },
  { day: "Day 30", journey: "Saving Money", mood: "Steady", text: "Packed lunch every day this month. The jar is filling up.", progress: 3 },
  { day: "Day 2", journey: "Learning to Swim", mood: "Brave", text: "Let go of the wall for five whole seconds today.", progress: 0 },
  { day: "Day 90", journey: "Healing After Loss", mood: "Gentle", text: "Laughed at an old photo instead of crying. Both are okay.", progress: 3 },
];

/* Hand-placed, uneven spots (percent of the right side) so the posts look scattered:
   some overlap each other, some sit behind the form, none line up. */
const SCATTER = [
  { top: 5, left: 5, rotate: -5, width: 280 },
  { top: 1, left: 64, rotate: 4, width: 290 },
  { top: 43, left: -2, rotate: 3, width: 265 },
  { top: 55, left: 79, rotate: -4, width: 270 },
  { top: 80, left: 11, rotate: -3, width: 280 },
  { top: 85, left: 54, rotate: 5, width: 270 },
];

type Moment = (typeof MOMENTS)[number];

function MomentCard({ moment, className, style }: { moment: Moment; className?: string; style?: CSSProperties }) {
  return (
    <figure className={className ? `${styles.momentCard} ${className}` : styles.momentCard} style={style}>
      <div className={styles.momentMeta}>
        <span className={styles.momentDay}>{moment.day}</span>
        <span>{moment.journey}</span>
        <span className={styles.momentMood}>{moment.mood}</span>
      </div>
      <blockquote>{moment.text}</blockquote>
      <div className={styles.timeline} aria-hidden="true">
        {Array.from({ length: 4 }, (_, index) => (
          <span key={index} className={index === moment.progress ? styles.timelineNow : index > moment.progress ? styles.timelineNext : undefined} />
        ))}
      </div>
    </figure>
  );
}

export default function Home() {
  const [mode, setMode] = useState<Mode>("login");
  const [csrfToken, setCsrfToken] = useState("");
  const [loginValues, setLoginValues] = useState({ identifier: "", password: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    apiRequest<{ csrf_token?: string }>("/api/v1/auth/csrf/", { method: "GET", operation: "auth.csrf", component: "AuthPage" })
      .then((payload) => setCsrfToken(payload.csrf_token ?? ""))
      .catch(() => setError("We could not prepare the secure form. Refresh and try again."));
  }, []);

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
        operation: "auth.login",
        component: "AuthPage",
      });
      setMessage("You are signed in. Your journey space is ready.");
      setLoginValues({ identifier: "", password: "" });
    } catch (submitError) {
      setError(submitError instanceof ApiError ? submitError.message : "Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.illustration} aria-label="Cryingdo introduction">
        <Link className={styles.brand} href="/" aria-label="Cryingdo home">
          <BrandLogo height={44} priority />
        </Link>

        <div className={styles.intro}>
          <p className={styles.eyebrow}>A quiet place for your journey</p>
          <h1>
            Keep the whole <span className={styles.highlight}>story.</span>
          </h1>
          <p className={styles.lede}>Share the journeys that shape you, one honest moment at a time.</p>

        </div>

        <div className={styles.moments} aria-label="Example moments">
          {MOMENTS.map((moment) => (
            <MomentCard key={moment.journey} moment={moment} />
          ))}
        </div>
      </section>

      <section className={styles.panel}>
        <div className={styles.wall} aria-hidden="true">
          {SCATTER.map((spot, index) => (
            <MomentCard
              key={index}
              moment={FLOATING_MOMENTS[index % FLOATING_MOMENTS.length]}
              style={{ top: `${spot.top}%`, left: `${spot.left}%`, width: spot.width, transform: `rotate(${spot.rotate}deg)` }}
            />
          ))}
        </div>
        <div className={styles.card}>
          <div className={styles.heading}>
            <h2>{mode === "login" ? "Welcome back" : "Create your account"}</h2>
            <p>{mode === "login" ? "Sign in to return to the moments you are building." : "Join Cryingdo and start keeping your story."}</p>
          </div>

          {mode === "login" ? (
            <>
              {message && <p className={styles.success} role="status">{message}</p>}
              {error && <p className={styles.error} role="alert">{error}</p>}
              <form onSubmit={submitLogin} className={authStyles.fields}>
                <label className={authStyles.field}>
                  Username or email
                  <input required name="identifier" placeholder="you@example.com or your username" maxLength={254} value={loginValues.identifier} onChange={(event) => setLoginValues({ ...loginValues, identifier: event.target.value })} autoComplete="username" autoCapitalize="none" spellCheck={false} />
                </label>
                <div className={authStyles.field}>
                  <span className={styles.labelRow}>
                    <label htmlFor="login-password">Password</label>
                    <Link className={styles.inlineLink} href="/reset-password">Forgot password?</Link>
                  </span>
                  <PasswordInput id="login-password" name="password" required placeholder="Enter your password" maxLength={128} value={loginValues.password} onChange={(event) => setLoginValues({ ...loginValues, password: event.target.value })} autoComplete="current-password" />
                </div>
                <button className={authStyles.primaryButton} disabled={isSubmitting || !csrfToken}>{isSubmitting ? "Signing in…" : "Sign in"}</button>
              </form>
              <p className={styles.switchPrompt}>
                New to Cryingdo?{" "}
                <button type="button" className={authStyles.linkButton} onClick={() => switchMode("signup")}>Create an account</button>
              </p>
            </>
          ) : (
            <>
              {error && <p className={styles.error} role="alert">{error}</p>}
              <SignupWizard csrfToken={csrfToken} onGoToSignIn={() => switchMode("login")} />
              <p className={styles.switchPrompt}>
                Already have an account?{" "}
                <button type="button" className={authStyles.linkButton} onClick={() => switchMode("login")}>Sign in</button>
              </p>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
