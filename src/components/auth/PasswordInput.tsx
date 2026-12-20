"use client";

import { useState, type InputHTMLAttributes } from "react";
import styles from "./auth.module.css";

type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type">;

/** Password input with a show/hide toggle. */
export function PasswordInput(props: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  return (
    <span className={styles.passwordField}>
      <input {...props} type={visible ? "text" : "password"} />
      <button
        type="button"
        className={styles.revealButton}
        onClick={() => setVisible((value) => !value)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
      >
        {visible ? "Hide" : "Show"}
      </button>
    </span>
  );
}
