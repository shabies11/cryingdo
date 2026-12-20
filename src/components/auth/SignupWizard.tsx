"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { API_BASE, ApiError, apiRequest } from "@/lib/api";
import { logClientEvent } from "@/lib/clientLog";
import { PasswordInput } from "./PasswordInput";
import styles from "./auth.module.css";

type Availability = "idle" | "checking" | "available" | "taken";

type SignupValues = {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: string;
  username: string;
  email: string;
  phone_number: string;
  password: string;
  password_confirmation: string;
  terms_accepted: boolean;
  privacy_accepted: boolean;
  profile_picture?: File;
};

type FieldName = keyof SignupValues;
type Errors = Partial<Record<FieldName, string>>;

const initialValues: SignupValues = {
  first_name: "",
  last_name: "",
  date_of_birth: "",
  gender: "",
  username: "",
  email: "",
  phone_number: "",
  password: "",
  password_confirmation: "",
  terms_accepted: false,
  privacy_accepted: false,
};

const STEPS: { id: string; label: string; title: string; description: string; fields: FieldName[] }[] = [
  { id: "about", label: "About you", title: "Tell us about you", description: "This is how people will know you on Cryingdo.", fields: ["first_name", "last_name", "date_of_birth", "gender"] },
  { id: "account", label: "Account", title: "Set up your account", description: "Pick a username and how we can reach you.", fields: ["username", "email", "phone_number"] },
  { id: "security", label: "Password", title: "Protect your account", description: "Choose a strong password you do not use anywhere else.", fields: ["password", "password_confirmation"] },
  { id: "finish", label: "Finish", title: "Review and finish", description: "Check your details, add a photo if you like, and agree to the terms.", fields: ["profile_picture", "terms_accepted", "privacy_accepted"] },
];

const GENDERS = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
  { value: "non_binary", label: "Non-binary" },
  { value: "prefer_not_to_say", label: "Prefer not to say" },
  { value: "other", label: "Other" },
];

// These mirror the backend rules in authentication/forms.py and normalization.py.
const USERNAME_PATTERN = /^[a-z0-9_]{3,30}$/;
const RESERVED_USERNAMES = new Set(["admin", "administrator", "support", "system", "api", "security"]);
const PHONE_PATTERN = /^\+[1-9]\d{7,14}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PICTURE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_PICTURE_BYTES = 5 * 1024 * 1024;

function normalizePhone(value: string) {
  const compact = value.trim().replace(/[\s\-()]/g, "");
  return compact.startsWith("00") ? `+${compact.slice(2)}` : compact;
}

function todayIso() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

function passwordChecks(values: SignupValues) {
  const { password, password_confirmation: confirmation } = values;
  return [
    { label: "At least 12 characters", met: password.length >= 12 },
    { label: "Not only numbers", met: password.length > 0 && !/^\d+$/.test(password) },
    { label: "Letters and numbers or symbols", met: /[a-z]/i.test(password) && /[^a-z]/i.test(password) },
    { label: "Both passwords match", met: password.length > 0 && password === confirmation },
  ];
}

function validateStep(stepIndex: number, values: SignupValues, username: Availability, email: Availability): Errors {
  const errors: Errors = {};
  const step = STEPS[stepIndex].id;
  if (step === "about") {
    if (!values.first_name.trim()) errors.first_name = "Enter your first name.";
    if (!values.last_name.trim()) errors.last_name = "Enter your last name.";
    if (!values.date_of_birth) errors.date_of_birth = "Enter your date of birth.";
    else if (values.date_of_birth > todayIso()) errors.date_of_birth = "Date of birth cannot be in the future.";
    if (!values.gender) errors.gender = "Choose an option.";
  }
  if (step === "account") {
    const name = values.username.trim();
    if (!USERNAME_PATTERN.test(name)) errors.username = "Use 3 to 30 lowercase letters, numbers, or underscores.";
    else if (RESERVED_USERNAMES.has(name)) errors.username = "That username is reserved.";
    else if (username === "taken") errors.username = "That username is already taken.";
    if (!EMAIL_PATTERN.test(values.email.trim())) errors.email = "Enter a valid email address.";
    else if (email === "taken") errors.email = "This email is already registered.";
    if (!PHONE_PATTERN.test(normalizePhone(values.phone_number))) errors.phone_number = "Enter your number with the country code, starting with +.";
  }
  if (step === "security") {
    if (values.password.length < 12) errors.password = "Use at least 12 characters.";
    else if (/^\d+$/.test(values.password)) errors.password = "Your password cannot be only numbers.";
    if (!values.password_confirmation) errors.password_confirmation = "Enter your password again.";
    else if (values.password !== values.password_confirmation) errors.password_confirmation = "Passwords do not match.";
  }
  if (step === "finish") {
    const picture = values.profile_picture;
    if (picture && !PICTURE_TYPES.includes(picture.type)) errors.profile_picture = "Use a JPEG, PNG, or WebP image.";
    else if (picture && picture.size > MAX_PICTURE_BYTES) errors.profile_picture = "Profile pictures must be 5 MB or smaller.";
    if (!values.terms_accepted) errors.terms_accepted = "You need to agree to the terms of service.";
    if (!values.privacy_accepted) errors.privacy_accepted = "You need to agree to the privacy policy.";
  }
  return errors;
}

function useAvailability(kind: "username" | "email", value: string, enabled: boolean): Availability {
  const [result, setResult] = useState<{ value: string; status: Availability }>({ value: "", status: "idle" });
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setResult({ value, status: "checking" });
      try {
        const response = await fetch(`${API_BASE}/api/v1/auth/availability/${kind}/?value=${encodeURIComponent(value)}`, {
          credentials: "include",
          signal: controller.signal,
        });
        const payload = await response.json();
        setResult({ value, status: payload.available ? "available" : "taken" });
      } catch (availabilityError) {
        if ((availabilityError as DOMException).name !== "AbortError") setResult({ value, status: "idle" });
      }
    }, 400);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [kind, value, enabled]);
  if (!enabled) return "idle";
  return result.value === value ? result.status : "checking";
}

type SignupWizardProps = {
  csrfToken: string;
  /** Called when the person wants to go to sign in after creating an account. */
  onGoToSignIn: () => void;
};

export function SignupWizard({ csrfToken, onGoToSignIn }: SignupWizardProps) {
  const [values, setValues] = useState(initialValues);
  const [stepIndex, setStepIndex] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdEmail, setCreatedEmail] = useState("");
  const doneHeadingRef = useRef<HTMLHeadingElement>(null);

  const username = values.username.trim();
  const email = values.email.trim();
  const usernameStatus = useAvailability("username", username, USERNAME_PATTERN.test(username) && !RESERVED_USERNAMES.has(username));
  const emailStatus = useAvailability("email", email, EMAIL_PATTERN.test(email));

  const step = STEPS[stepIndex];
  const isLastStep = stepIndex === STEPS.length - 1;
  const checks = useMemo(() => passwordChecks(values), [values]);
  const strength = checks.filter((check) => check.met).length;

  const pictureUrl = useMemo(() => (values.profile_picture ? URL.createObjectURL(values.profile_picture) : ""), [values.profile_picture]);
  useEffect(() => () => {
    if (pictureUrl) URL.revokeObjectURL(pictureUrl);
  }, [pictureUrl]);

  // Each step focuses its first field (autoFocus); the step heading is announced through aria-live.
  // After the account is created, move focus to the confirmation heading.
  useEffect(() => {
    if (createdEmail) doneHeadingRef.current?.focus();
  }, [createdEmail]);

  function update<K extends FieldName>(field: K, value: SignupValues[K]) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function goToStep(index: number) {
    setFormError("");
    setStepIndex(index);
  }

  function continueToNextStep() {
    const stepErrors = validateStep(stepIndex, values, usernameStatus, emailStatus);
    const invalid = Object.keys(stepErrors);
    if (invalid.length) {
      setErrors(stepErrors);
      logClientEvent({ operation: "auth.signup.step", component: "SignupWizard", target: `step:${step.id}`, result: "failure", failureCategory: "validation_error", context: { invalidFields: invalid } });
      return;
    }
    if (step.id === "account" && (usernameStatus === "checking" || emailStatus === "checking")) {
      setFormError("Still checking your username and email. Try again in a moment.");
      return;
    }
    logClientEvent({ operation: "auth.signup.step", component: "SignupWizard", target: `step:${step.id}`, result: "success" });
    goToStep(stepIndex + 1);
  }

  async function submit() {
    for (let index = 0; index < STEPS.length; index += 1) {
      const stepErrors = validateStep(index, values, usernameStatus, emailStatus);
      if (Object.keys(stepErrors).length) {
        setErrors(stepErrors);
        goToStep(index);
        return;
      }
    }
    setIsSubmitting(true);
    setFormError("");
    const payload = new FormData();
    (Object.entries(values) as [FieldName, SignupValues[FieldName]][]).forEach(([key, value]) => {
      if (key === "profile_picture" || value === undefined) return;
      payload.append(key, key === "phone_number" ? normalizePhone(String(value)) : String(value));
    });
    if (values.profile_picture) payload.append("profile_picture", values.profile_picture);
    try {
      await apiRequest("/api/v1/auth/signup/", {
        method: "POST",
        headers: { "X-CSRFToken": csrfToken },
        body: payload,
        operation: "auth.signup",
        component: "SignupWizard",
      });
      setCreatedEmail(email);
      setValues(initialValues);
    } catch (submitError) {
      if (submitError instanceof ApiError && Object.keys(submitError.fields).length) {
        const serverErrors: Errors = {};
        Object.entries(submitError.fields).forEach(([field, messages]) => {
          serverErrors[field as FieldName] = messages[0];
        });
        setErrors(serverErrors);
        const firstStep = STEPS.findIndex((candidate) => candidate.fields.some((field) => serverErrors[field]));
        if (firstStep >= 0) setStepIndex(firstStep);
        setFormError("Some details need another look. We marked them for you.");
      } else {
        setFormError((submitError as Error).message);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLastStep) submit();
    else continueToNextStep();
  }

  if (createdEmail) {
    return (
      <div className={styles.doneState} role="status">
        <span className={styles.doneIcon} aria-hidden="true">
          <svg viewBox="0 0 24 24" width="28" height="28"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </span>
        <h3 ref={doneHeadingRef} tabIndex={-1}>Check your inbox</h3>
        <p>
          We sent a verification link to <strong>{createdEmail}</strong>. Open it to activate your account, then sign in to start your first journey.
        </p>
        <button type="button" className={styles.primaryButton} onClick={onGoToSignIn}>Go to sign in</button>
      </div>
    );
  }

  const fieldProps = (field: FieldName) => ({
    id: `signup-${field}`,
    name: field,
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? `signup-${field}-error` : undefined,
  });
  const fieldError = (field: FieldName) =>
    errors[field] ? <span className={styles.fieldError} id={`signup-${field}-error`}>{errors[field]}</span> : null;

  const statusBadge = (status: Availability, takenLabel: string) => {
    if (status === "checking") return <small className={styles.statusBadge}>Checking…</small>;
    if (status === "available") return <small className={`${styles.statusBadge} ${styles.good}`}>Available</small>;
    if (status === "taken") return <small className={`${styles.statusBadge} ${styles.bad}`}>{takenLabel}</small>;
    return null;
  };

  const required = <span className={styles.required} aria-hidden="true">*</span>;
  const req = { required: true, "aria-required": true } as const;

  const genderLabel = GENDERS.find((option) => option.value === values.gender)?.label ?? "";

  return (
    <form className={styles.wizard} onSubmit={onSubmit} noValidate>
      <div className={styles.progressTrack} role="progressbar" aria-label="Sign up progress" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={stepIndex + 1}>
        <span style={{ width: `${((stepIndex + 1) / STEPS.length) * 100}%` }} />
      </div>

      <div className={styles.stepHeading} aria-live="polite">
        <p className={styles.srOnly}>Step {stepIndex + 1} of {STEPS.length}</p>
        <h3>{step.title}</h3>
        <p>{step.description}</p>
      </div>

      {formError && <p className={styles.formError} role="alert">{formError}</p>}

      {step.id === "about" && (
        <div className={styles.fields}>
          <div className={styles.twoColumn}>
            <label className={styles.field}><span>First name {required}</span><input {...fieldProps("first_name")} {...req} placeholder="e.g. Ayesha" maxLength={100} value={values.first_name} onChange={(event) => update("first_name", event.target.value)} autoComplete="given-name" autoFocus />{fieldError("first_name")}</label>
            <label className={styles.field}><span>Last name {required}</span><input {...fieldProps("last_name")} {...req} placeholder="e.g. Khan" maxLength={100} value={values.last_name} onChange={(event) => update("last_name", event.target.value)} autoComplete="family-name" />{fieldError("last_name")}</label>
          </div>
          <div className={styles.twoColumn}>
            <label className={styles.field}><span>Date of birth {required}</span><input {...fieldProps("date_of_birth")} {...req} type="date" max={todayIso()} value={values.date_of_birth} onChange={(event) => update("date_of_birth", event.target.value)} autoComplete="bday" />{fieldError("date_of_birth")}</label>
            <label className={styles.field}><span>Gender {required}</span><select {...fieldProps("gender")} {...req} value={values.gender} onChange={(event) => update("gender", event.target.value)}><option value="" disabled>Select your gender</option>{GENDERS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>{fieldError("gender")}</label>
          </div>
        </div>
      )}

      {step.id === "account" && (
        <div className={styles.fields}>
          <label className={styles.field}>
            <span>Username {required}</span>
            <span className={styles.withStatus}>
              <span className={styles.prefix} aria-hidden="true">@</span>
              <input {...fieldProps("username")} {...req} className={styles.prefixed} placeholder="your_name" minLength={3} maxLength={30} value={values.username} onChange={(event) => update("username", event.target.value.toLowerCase())} autoComplete="username" autoCapitalize="none" spellCheck={false} autoFocus />
              {statusBadge(usernameStatus, "Taken")}
            </span>
            {errors.username ? fieldError("username") : <span className={styles.fieldHint}>Lowercase letters, numbers and underscores.</span>}
          </label>
          <label className={styles.field}>
            <span>Email address {required}</span>
            <span className={styles.withStatus}>
              <input {...fieldProps("email")} {...req} type="email" placeholder="you@example.com" maxLength={254} value={values.email} onChange={(event) => update("email", event.target.value)} autoComplete="email" />
              {statusBadge(emailStatus, "Registered")}
            </span>
            {errors.email ? fieldError("email") : <span className={styles.fieldHint}>We will send a link to verify it.</span>}
          </label>
          <label className={styles.field}>
            <span>Phone number {required}</span>
            <input {...fieldProps("phone_number")} {...req} type="tel" inputMode="tel" placeholder="Phone number with country code" value={values.phone_number} onChange={(event) => update("phone_number", event.target.value)} autoComplete="tel" />
            {errors.phone_number ? fieldError("phone_number") : <span className={styles.fieldHint}>Include your country code, starting with +.</span>}
          </label>
        </div>
      )}

      {step.id === "security" && (
        <div className={styles.fields}>
          <label className={styles.field}><span>Password {required}</span><PasswordInput {...fieldProps("password")} {...req} placeholder="At least 12 characters" minLength={12} maxLength={128} value={values.password} onChange={(event) => update("password", event.target.value)} autoComplete="new-password" autoFocus />{fieldError("password")}</label>
          <div className={styles.strength} aria-hidden="true">
            {checks.map((check, index) => <span key={check.label} className={index < strength ? styles[`strength${strength}`] : ""} />)}
          </div>
          <ul className={styles.checklist} aria-label="Password requirements">
            {checks.map((check) => (
              <li key={check.label} className={check.met ? styles.met : ""}>
                <span aria-hidden="true">{check.met ? "✓" : "•"}</span>
                {check.label}
                <span className={styles.srOnly}>{check.met ? " (done)" : " (not yet)"}</span>
              </li>
            ))}
          </ul>
          <label className={styles.field}><span>Confirm password {required}</span><PasswordInput {...fieldProps("password_confirmation")} {...req} placeholder="Type your password again" maxLength={128} value={values.password_confirmation} onChange={(event) => update("password_confirmation", event.target.value)} autoComplete="new-password" />{fieldError("password_confirmation")}</label>
        </div>
      )}

      {step.id === "finish" && (
        <div className={styles.fields}>
          <div className={styles.avatarRow}>
            <span className={styles.avatar} aria-hidden="true">
              {pictureUrl ? (
                // A local preview from an object URL; next/image does not apply here.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={pictureUrl} alt="" />
              ) : (
                `${values.first_name.trim().charAt(0)}${values.last_name.trim().charAt(0)}`.toUpperCase() || "?"
              )}
            </span>
            <div>
              <label className={styles.uploadButton}>
                {values.profile_picture ? "Change photo" : "Add a profile photo"}
                <input {...fieldProps("profile_picture")} type="file" accept={PICTURE_TYPES.join(",")} onChange={(event) => update("profile_picture", event.target.files?.[0])} />
              </label>
              {values.profile_picture && <button type="button" className={styles.linkButton} onClick={() => update("profile_picture", undefined)}>Remove</button>}
              {errors.profile_picture ? fieldError("profile_picture") : <span className={styles.fieldHint}>Optional. JPEG, PNG or WebP, up to 5 MB.</span>}
            </div>
          </div>

          <dl className={styles.review}>
            <div><dt>Name</dt><dd>{values.first_name} {values.last_name}</dd><button type="button" className={styles.linkButton} onClick={() => goToStep(0)}>Edit</button></div>
            <div><dt>Born</dt><dd>{values.date_of_birth}{genderLabel && ` · ${genderLabel}`}</dd><button type="button" className={styles.linkButton} onClick={() => goToStep(0)}>Edit</button></div>
            <div><dt>Username</dt><dd>@{values.username}</dd><button type="button" className={styles.linkButton} onClick={() => goToStep(1)}>Edit</button></div>
            <div><dt>Email</dt><dd>{values.email}</dd><button type="button" className={styles.linkButton} onClick={() => goToStep(1)}>Edit</button></div>
            <div><dt>Phone</dt><dd>{normalizePhone(values.phone_number)}</dd><button type="button" className={styles.linkButton} onClick={() => goToStep(1)}>Edit</button></div>
          </dl>

          <label className={styles.checkbox}>
            <input {...fieldProps("terms_accepted")} {...req} type="checkbox" checked={values.terms_accepted} onChange={(event) => update("terms_accepted", event.target.checked)} />
            <span>I agree to the terms of service. {required}</span>
          </label>
          {fieldError("terms_accepted")}
          <label className={styles.checkbox}>
            <input {...fieldProps("privacy_accepted")} {...req} type="checkbox" checked={values.privacy_accepted} onChange={(event) => update("privacy_accepted", event.target.checked)} />
            <span>I agree to the privacy policy. {required}</span>
          </label>
          {fieldError("privacy_accepted")}
        </div>
      )}

      <div className={styles.actions}>
        {stepIndex > 0 && <button type="button" className={styles.secondaryButton} onClick={() => goToStep(stepIndex - 1)} disabled={isSubmitting}>Back</button>}
        <button type="submit" className={styles.primaryButton} disabled={isSubmitting || (isLastStep && !csrfToken)}>
          {isLastStep ? (isSubmitting ? "Creating account…" : "Create account") : "Continue"}
        </button>
      </div>
    </form>
  );
}
