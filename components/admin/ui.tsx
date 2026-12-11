"use client";

import Link from "next/link";
import { Loader2, X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useSyncExternalStore,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";

/* ------------------------------------------------------------------ */
/* Layout                                                              */
/* ------------------------------------------------------------------ */

export function PageHeader({
  title,
  description,
  actions,
  meta,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  meta?: ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="admin-display text-[2.5rem] leading-[1.05] text-adm-ink sm:text-[2.75rem]">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-adm-muted">{description}</p>}
        {meta && <div className="mt-3 flex flex-wrap items-center gap-2">{meta}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Panel({
  children,
  className = "",
  title,
  description,
  actions,
  id,
}: {
  children: ReactNode;
  className?: string;
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  id?: string;
}) {
  const headingId = useId();
  return (
    <section
      id={id}
      aria-labelledby={title ? headingId : undefined}
      className={`rounded-2xl border border-adm-line bg-white shadow-[0_1px_2px_rgba(11,43,42,0.05)] ${className}`}
    >
      {(title || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-adm-line-soft px-5 py-4 sm:px-6">
          <div className="min-w-0">
            {title && (
              <h2 id={headingId} className="text-[17px] font-semibold text-adm-ink">
                {title}
              </h2>
            )}
            {description && <p className="mt-0.5 text-sm text-adm-muted">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Buttons                                                             */
/* ------------------------------------------------------------------ */

type Variant = "primary" | "secondary" | "ghost" | "danger" | "success";
type Size = "sm" | "md";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-adm-primary text-white hover:bg-adm-primary-deep border border-transparent",
  secondary: "bg-white text-adm-ink border border-adm-line hover:border-adm-primary hover:text-adm-primary",
  ghost: "bg-transparent text-adm-ink-2 border border-transparent hover:bg-adm-subtle",
  danger: "bg-white text-adm-danger border border-[#f1c4c0] hover:bg-adm-danger-soft",
  success: "bg-white text-adm-ok border border-[#b9e2d3] hover:bg-adm-ok-soft",
};

const SIZES: Record<Size, string> = {
  sm: "min-h-9 gap-1.5 rounded-lg px-3 text-[13px]",
  md: "min-h-11 gap-2 rounded-xl px-4 text-sm",
};

export function buttonClass(variant: Variant = "secondary", size: Size = "md", extra = "") {
  return `inline-flex shrink-0 items-center justify-center whitespace-nowrap font-medium transition-colors ${VARIANTS[variant]} ${SIZES[size]} ${extra}`;
}

export function Button({
  variant = "secondary",
  size = "md",
  loading = false,
  icon,
  className = "",
  children,
  disabled,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
}) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClass(variant, size, className)}
    >
      {loading ? <Loader2 size={size === "sm" ? 14 : 16} className="animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  variant = "secondary",
  size = "md",
  icon,
  children,
  external = false,
  className = "",
}: {
  href: string;
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  children: ReactNode;
  external?: boolean;
  className?: string;
}) {
  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={buttonClass(variant, size, className)}>
        {icon}
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={buttonClass(variant, size, className)}>
      {icon}
      {children}
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/* Badges                                                              */
/* ------------------------------------------------------------------ */

export type { Tone } from "@/lib/admin/format";
import type { Tone } from "@/lib/admin/format";


const TONES: Record<Tone, string> = {
  ok: "bg-adm-ok-soft text-adm-ok",
  wait: "bg-adm-wait-soft text-adm-wait",
  danger: "bg-adm-sindoor-soft text-adm-sindoor",
  neutral: "bg-adm-canvas text-adm-muted",
  gold: "bg-white text-adm-gold-ink ring-1 ring-inset ring-adm-gold",
  primary: "bg-adm-primary-soft text-adm-primary-deep",
  live: "bg-adm-danger text-white",
  warn: "bg-white text-adm-warn ring-1 ring-inset ring-[#f0c68f]",
};

const DOTS: Record<Tone, string> = {
  ok: "bg-adm-ok",
  wait: "bg-adm-wait",
  danger: "bg-adm-sindoor",
  neutral: "bg-adm-faint",
  gold: "bg-adm-gold",
  primary: "bg-adm-primary",
  live: "bg-white adm-pulse",
  warn: "bg-adm-warn",
};

export function Badge({ tone = "neutral", dot = false, children }: { tone?: Tone; dot?: boolean; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${TONES[tone]}`}>
      {dot && <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${DOTS[tone]}`} />}
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Forms                                                               */
/* ------------------------------------------------------------------ */

export const inputClass = "mt-1.5 block min-h-11 w-full rounded-xl px-3.5 py-2.5 transition-colors";

export function Field({
  label,
  htmlFor,
  hint,
  error,
  optional,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: ReactNode;
  error?: string | null;
  optional?: boolean;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="flex items-baseline gap-2 text-sm font-medium text-adm-ink-2">
        {label}
        {optional && <span className="text-xs font-normal text-adm-faint">Optional</span>}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="mt-1.5 text-[13px] text-adm-danger">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${htmlFor}-hint`} className="mt-1.5 text-[13px] leading-snug text-adm-faint">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

export function Stepper({
  id,
  value,
  onChange,
  min = 1,
  max = 50,
  label,
}: {
  id: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  label: string;
}) {
  const clamp = (v: number) => Math.min(max, Math.max(min, v));
  return (
    <div className="mt-1.5 inline-flex h-11 items-stretch overflow-hidden rounded-xl border border-adm-line-strong bg-white">
      <button
        type="button"
        aria-label={`Fewer ${label}`}
        onClick={() => onChange(clamp(value - 1))}
        disabled={value <= min}
        className="grid w-11 place-items-center text-lg text-adm-ink-2 hover:bg-adm-subtle"
      >
        −
      </button>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(clamp(Number(e.target.value) || min))}
        className="w-16 border-x border-y-0 text-center [appearance:textfield] focus:outline-offset-[-2px] [&::-webkit-inner-spin-button]:appearance-none"
        style={{ borderColor: "var(--color-adm-line-soft)" }}
        data-num
      />
      <button
        type="button"
        aria-label={`More ${label}`}
        onClick={() => onChange(clamp(value + 1))}
        disabled={value >= max}
        className="grid w-11 place-items-center text-lg text-adm-ink-2 hover:bg-adm-subtle"
      >
        +
      </button>
    </div>
  );
}

/** Filter chips with counts. */
export function FilterChips<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-3.5 text-[13px] font-medium transition-colors sm:min-h-9 ${
              active
                ? "border-adm-ink bg-adm-ink text-white"
                : "border-adm-line bg-white text-adm-ink-2 hover:border-adm-primary hover:text-adm-primary"
            }`}
          >
            {o.label}
            {o.count !== undefined && (
              <span
                data-num
                className={`rounded-full px-1.5 text-xs ${active ? "bg-white/20 text-white" : "bg-adm-canvas text-adm-muted"}`}
              >
                {o.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Feedback                                                            */
/* ------------------------------------------------------------------ */

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon?: ReactNode;
  title: string;
  body?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      {icon && <div className="grid h-12 w-12 place-items-center rounded-2xl bg-adm-primary-soft text-adm-primary">{icon}</div>}
      <p className="mt-4 text-[15px] font-semibold text-adm-ink">{title}</p>
      {body && <p className="mt-1 max-w-sm text-sm leading-relaxed text-adm-muted">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function InlineAlert({ tone = "danger", children, onDismiss }: { tone?: "danger" | "warn" | "info"; children: ReactNode; onDismiss?: () => void }) {
  const styles = {
    danger: "border-[#f1c4c0] bg-adm-danger-soft text-adm-danger",
    warn: "border-[#f0c68f] bg-white text-adm-warn",
    info: "border-adm-line bg-adm-primary-soft text-adm-primary-deep",
  }[tone];
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${styles}`}>
      <div className="min-w-0 flex-1">{children}</div>
      {onDismiss && (
        <button type="button" onClick={onDismiss} aria-label="Dismiss" className="-m-1 grid h-8 w-8 place-items-center rounded-lg hover:bg-black/5">
          <X size={15} aria-hidden />
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Dialogs                                                             */
/* ------------------------------------------------------------------ */

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/* Open modals, topmost last: only the top one answers keys, and the page stays locked until all close. */
const modalStack: symbol[] = [];
let savedOverflow = "";

/** Escape to close, Tab kept inside, focus returned to the opener, page scroll locked. */
function useModal(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const me = Symbol("modal");
    if (modalStack.length === 0) {
      savedOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    modalStack.push(me);
    const opener = document.activeElement as HTMLElement | null;

    const node = ref.current;
    const first = node?.querySelector<HTMLElement>("[data-autofocus]") ?? node?.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (modalStack[modalStack.length - 1] !== me) return;
      if (e.key === "Escape") {
        e.preventDefault();
        closeRef.current();
        return;
      }
      if (e.key !== "Tab" || !node) return;
      const items = Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
      if (items.length === 0) return;
      const head = items[0];
      const tail = items[items.length - 1];
      if (e.shiftKey && document.activeElement === head) {
        e.preventDefault();
        tail.focus();
      } else if (!e.shiftKey && document.activeElement === tail) {
        e.preventDefault();
        head.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      const at = modalStack.indexOf(me);
      if (at >= 0) modalStack.splice(at, 1);
      if (modalStack.length === 0) document.body.style.overflow = savedOverflow;
      if (opener?.isConnected) opener.focus();
    };
  }, [open]);

  return ref;
}

export function Drawer({
  open,
  onClose,
  title,
  description,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const ref = useModal(open, onClose);
  const titleId = useId();
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60]">
      <div className="adm-in absolute inset-0 bg-[#062019]/45 backdrop-blur-[2px]" onClick={onClose} aria-hidden />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="adm-slide absolute inset-y-0 right-0 flex w-full max-w-xl flex-col bg-white shadow-[-20px_0_60px_rgba(6,32,25,0.25)]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-adm-line-soft px-5 py-4 sm:px-7 sm:py-5">
          <div className="min-w-0">
            <h2 id={titleId} className="admin-display text-[1.75rem] leading-tight text-adm-ink">
              {title}
            </h2>
            {description && <div className="mt-1 text-sm text-adm-muted">{description}</div>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-adm-muted hover:bg-adm-subtle hover:text-adm-ink"
          >
            <X size={18} aria-hidden />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-7">{children}</div>
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-adm-line-soft bg-white px-5 py-4 sm:px-7">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  tone = "danger",
  busy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  body?: ReactNode;
  confirmLabel: string;
  tone?: "danger" | "primary";
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useModal(open, onCancel);
  const titleId = useId();
  const bodyId = useId();
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center p-4">
      <div className="adm-in absolute inset-0 bg-[#062019]/50" onClick={onCancel} aria-hidden />
      <div
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={body ? bodyId : undefined}
        className="adm-in relative w-full max-w-md rounded-2xl bg-white p-6 shadow-[0_30px_80px_rgba(6,32,25,0.35)]"
      >
        <h2 id={titleId} className="text-lg font-semibold text-adm-ink">
          {title}
        </h2>
        {body && (
          <div id={bodyId} className="mt-2 text-sm leading-relaxed text-adm-muted">
            {body}
          </div>
        )}
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Button onClick={onCancel} data-autofocus>
            Cancel
          </Button>
          <Button
            variant={tone === "danger" ? "danger" : "primary"}
            loading={busy}
            onClick={onConfirm}
            className={tone === "danger" ? "!border-adm-danger !bg-adm-danger !text-white hover:!bg-[#912018]" : ""}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const noopSubscribe = () => () => {};

/** window.location.origin after hydration ("" while rendering on the server). */
export function useOrigin() {
  return useSyncExternalStore(noopSubscribe, () => window.location.origin, () => "");
}

/** Copy text, falling back to a hidden textarea where the Clipboard API is unavailable (http, old Safari). */
export function useCopy() {
  return useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    }
  }, []);
}
