"use client";

import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { ArrowUpRight, Loader2, Paperclip } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ComposerHandle {
  setValue: (v: string) => void;
  focus: () => void;
}

interface Props {
  onSubmit: (value: string) => void | Promise<void>;
  maxChars: number;
  minChars?: number;
  placeholder?: string;
  submitLabel?: string;
  busy?: boolean;
  busyLabel?: string;
  disabled?: boolean;
  error?: string | null;
  size?: "hero" | "compact";
  attachmentsEnabled?: boolean;
  label?: string;
  describedBy?: string;
}

/** Auto-expanding prompt composer. Enter submits, Shift+Enter adds a line. */
export const Composer = forwardRef<ComposerHandle, Props>(function Composer(
  { onSubmit, maxChars, minChars = 12, placeholder = "What would you like to accomplish?", submitLabel = "Explore my request", busy, busyLabel = "Preparing…", disabled, error, size = "hero", attachmentsEnabled, label = "Describe what you would like to accomplish", describedBy },
  ref,
) {
  const [value, setValue] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const ta = useRef<HTMLTextAreaElement>(null);
  const hero = size === "hero";

  const resize = useCallback(() => {
    const el = ta.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, hero ? 360 : 220)}px`;
  }, [hero]);

  useEffect(resize, [value, resize]);

  useImperativeHandle(ref, () => ({
    setValue: (v) => {
      setValue(v.slice(0, maxChars));
      setLocalError(null);
      requestAnimationFrame(() => {
        ta.current?.focus();
        ta.current?.setSelectionRange(v.length, v.length);
      });
    },
    focus: () => ta.current?.focus(),
  }));

  const submit = async () => {
    const v = value.trim();
    if (busy || disabled) return;
    if (v.length < minChars) {
      setLocalError(v.length === 0 ? "Describe what you would like to accomplish." : "Add a little more detail so we can assess your request.");
      ta.current?.focus();
      return;
    }
    setLocalError(null);
    await onSubmit(v);
  };

  const shownError = localError ?? error;
  const remaining = maxChars - value.length;
  const errId = "composer-error";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      className={cn(
        "group relative rounded-[22px] border bg-white transition-[border-color,box-shadow] duration-200",
        shownError ? "border-red-ink/50" : "border-silver focus-within:border-blue/60",
        hero ? "shadow-composer focus-within:shadow-[0_1px_2px_rgb(11_21_38/0.04),0_16px_48px_-12px_rgb(49_92_232/0.28)]" : "shadow-card",
      )}
      aria-busy={busy}
    >
      <label htmlFor="composer-input" className="sr-only">
        {label}
      </label>
      <textarea
        id="composer-input"
        ref={ta}
        value={value}
        onChange={(e) => {
          setValue(e.target.value.slice(0, maxChars));
          if (localError) setLocalError(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            void submit();
          }
        }}
        placeholder={placeholder}
        rows={hero ? 3 : 1}
        maxLength={maxChars}
        disabled={disabled}
        aria-invalid={Boolean(shownError)}
        aria-describedby={[shownError ? errId : null, describedBy].filter(Boolean).join(" ") || undefined}
        enterKeyHint="send"
        className={cn(
          "block w-full resize-none bg-transparent text-navy placeholder:text-slate-muted/90 focus:outline-none",
          hero ? "min-h-[120px] px-5 pt-5 pb-2 text-[17px] leading-relaxed sm:px-6 sm:pt-6 sm:text-lg" : "min-h-[52px] px-4 pt-3.5 pb-1 text-[15px] leading-relaxed",
        )}
      />
      <div className={cn("flex items-center justify-between gap-3", hero ? "px-3 pb-3 sm:px-4 sm:pb-4" : "px-2.5 pb-2.5")}>
        <div className="flex items-center gap-2 pl-1">
          {attachmentsEnabled && (
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-md text-slate-muted" title="You can attach files when you submit your project">
              <Paperclip className="size-[18px]" aria-hidden />
              <span className="sr-only">Files can be attached when you submit your project</span>
            </span>
          )}
          <span className={cn("text-xs tabular-nums transition-opacity", remaining < 400 ? "text-slate-muted opacity-100" : "opacity-0")} aria-live="polite">
            {remaining < 400 ? `${remaining} characters left` : ""}
          </span>
        </div>
        <button
          type="submit"
          disabled={busy || disabled}
          className={cn(
            "inline-flex items-center justify-center gap-2 rounded-[12px] bg-blue font-medium text-white transition-colors hover:bg-blue-600 disabled:opacity-60",
            hero ? "h-12 px-5 text-[15px] sm:h-[52px] sm:px-6 sm:text-base" : "h-10 px-4 text-sm",
          )}
        >
          {busy ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden />
              <span>{busyLabel}</span>
            </>
          ) : (
            <>
              <span>{submitLabel}</span>
              <ArrowUpRight className="size-[18px]" aria-hidden />
            </>
          )}
        </button>
      </div>
      {shownError && (
        <p id={errId} role="alert" className="px-5 pb-4 text-sm text-red-ink sm:px-6">
          {shownError}
        </p>
      )}
    </form>
  );
});
