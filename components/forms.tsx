"use client";

import { useEffect, useId, useState } from "react";
import { gamePath, isUsername, parseGameLink } from "@/lib/chesscom/link";
import { rememberedName, rememberName } from "@/lib/store";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { cn } from "@/lib/utils";

function ErrorText({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <p id={id} role="alert" className="font-semibold text-blunder">
      {children}
    </p>
  );
}

export function LinkForm({ initial = "", problem = "", inline }: { initial?: string; problem?: string; inline?: boolean }) {
  const id = useId();
  const [value, setValue] = useState(initial);
  const [error, setError] = useState(problem);
  return (
    <form
      className="flex flex-col gap-2.5"
      onSubmit={(e) => {
        e.preventDefault();
        const ref = parseGameLink(value);
        if (!ref) return setError("That doesn’t look like a Chess.com game link.");
        // A full page load, because the review page reads its game from the address.
        window.location.assign(gamePath(ref));
      }}
    >
      <label htmlFor={id} className="font-semibold">
        Paste your game link
      </label>
      <div className={cn("flex flex-col gap-2.5", inline && "wide:flex-row")}>
        <Input
          id={id}
          type="text"
          inputMode="url"
          autoComplete="off"
          placeholder="chess.com/game/live/…"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError("");
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <Button type="submit" variant="cta" size="xl" className={cn(inline && "wide:flex-none")}>
          Review game
        </Button>
      </div>
      {error && <ErrorText id={`${id}-error`}>{error}</ErrorText>}
    </form>
  );
}

export function UsernameForm({ onSubmit, initial, action, problem = "", busy, hint }: {
  onSubmit: (name: string) => void;
  initial?: string;
  action: string;
  problem?: string;
  busy?: boolean;
  hint?: string;
}) {
  const id = useId();
  const [value, setValue] = useState(initial ?? "");
  const [error, setError] = useState("");
  // Storage is only readable in the browser, after the static page has loaded.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (initial === undefined) setValue((v) => v || rememberedName());
  }, [initial]);
  const shown = error || problem;
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const name = value.trim().replace(/^@/, "");
        if (!isUsername(name)) return setError("Use only letters, numbers, hyphens and underscores.");
        setError("");
        rememberName(name);
        onSubmit(name);
      }}
    >
      <label htmlFor={id} className="font-semibold">
        Chess.com username
      </label>
      <div className="flex flex-col gap-2.5 wide:flex-row">
        <Input
          id={id}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError("");
          }}
          aria-invalid={shown ? true : undefined}
          aria-describedby={shown ? `${id}-error` : hint ? `${id}-hint` : undefined}
        />
        <Button type="submit" size="lg" className="text-base wide:min-w-38 wide:flex-none" disabled={busy}>
          {action}
        </Button>
      </div>
      {shown ? <ErrorText id={`${id}-error`}>{shown}</ErrorText> : hint && <p id={`${id}-hint`} className="text-muted">{hint}</p>}
    </form>
  );
}
