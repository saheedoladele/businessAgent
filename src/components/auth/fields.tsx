"use client";

import { useState } from "react";
import { Building2, Eye, EyeOff, Globe, Lock, Mail, UserRound, type LucideIcon } from "lucide-react";

const ICONS: Record<string, LucideIcon> = { mail: Mail, lock: Lock, user: UserRound, building: Building2, globe: Globe };

type FieldProps = {
  label: string;
  name: string;
  type?: string;
  icon?: keyof typeof ICONS;
  error?: string;
  defaultValue?: string;
  autoComplete?: string;
  placeholder?: string;
  hint?: string;
  required?: boolean;
};

/** Labelled input with a leading icon and its error underneath. */
export function Field({ label, name, type = "text", icon, error, defaultValue, autoComplete, placeholder, hint, required = true }: FieldProps) {
  const id = `f-${name}`;
  const Icon = icon ? ICONS[icon] : null;
  const [show, setShow] = useState(false);
  const isPassword = type === "password";

  return (
    <div className="auth-field">
      <label htmlFor={id} className="label">
        {label} {hint && <span className="hint">{hint}</span>}
      </label>
      <div className={`input-wrap${Icon ? " has-icon" : ""}${isPassword ? " has-toggle" : ""}`}>
        {Icon && <Icon size={17} className="input-icon-lead" aria-hidden />}
        <input
          id={id}
          name={name}
          type={isPassword && show ? "text" : type}
          defaultValue={defaultValue}
          autoComplete={autoComplete}
          placeholder={placeholder}
          required={required}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-err` : undefined}
        />
        {isPassword && (
          <button type="button" className="input-toggle" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}>
            {show ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        )}
      </div>
      {error && (
        <p id={`${id}-err`} className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}
