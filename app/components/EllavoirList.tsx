import { useEffect, useId, useState } from "react";
import { useFetcher } from "react-router";

export const LIST_CODE = "ELLAVOIRLIST";

type Result = { ok: true } | { ok: false; message: string };

/** The Ellavoir List sign-up: email only, a quiet welcome, no discount on price. */
export function ListForm({ tone = "dark", onJoined }: { tone?: "dark" | "light"; onJoined?: () => void }) {
  const fetcher = useFetcher<Result>();
  const id = useId();
  const busy = fetcher.state !== "idle";
  const result = fetcher.data;

  useEffect(() => {
    if (result?.ok) onJoined?.();
  }, [result, onJoined]);

  if (result?.ok) {
    return (
      <div className={`list-done list-${tone}`} role="status">
        <p className="list-done-title">Welcome to the List.</p>
        <p>
          Your first order ships free with the code <strong>{LIST_CODE}</strong> at checkout. We
          will write only when there is something worth seeing.
        </p>
      </div>
    );
  }

  return (
    <fetcher.Form method="post" action="/api/list" className={`list-form list-${tone}`}>
      <label htmlFor={`${id}-email`} className="sr-only">
        Email address
      </label>
      <div className="list-field">
        <input
          id={`${id}-email`}
          type="email"
          name="email"
          required
          autoComplete="email"
          placeholder="Your email address"
          aria-describedby={result && !result.ok ? `${id}-error` : undefined}
        />
        <button type="submit" disabled={busy}>
          {busy ? "Joining…" : "Join"}
        </button>
      </div>
      {result && !result.ok ? (
        <p id={`${id}-error`} className="list-error" role="alert">
          {result.message}
        </p>
      ) : null}
    </fetcher.Form>
  );
}

const SEEN_KEY = "ev-list-invite";

/** A small invitation that appears once a visitor has spent time with the collection. */
export function ListInvite() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      const last = Number(window.localStorage.getItem(SEEN_KEY) ?? 0);
      if (Date.now() - last < 1000 * 60 * 60 * 24 * 21) return;
    } catch {
      return;
    }
    let shown = false;
    const show = () => {
      if (shown) return;
      // The footer already offers the List; do not repeat it there.
      const footerList = document.querySelector(".footer-list")?.getBoundingClientRect();
      if (footerList && footerList.top < window.innerHeight) return;
      shown = true;
      setOpen(true);
      try {
        window.localStorage.setItem(SEEN_KEY, String(Date.now()));
      } catch {
        /* private mode */
      }
    };
    const timer = window.setTimeout(show, 40_000);
    const onScroll = () => {
      const depth = (window.scrollY + window.innerHeight) / document.documentElement.scrollHeight;
      if (depth > 0.45) show();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <aside className="list-invite" data-open={open || undefined} aria-label="The Ellavoir List" aria-hidden={!open}>
      <button type="button" className="list-close" aria-label="Close" onClick={() => setOpen(false)} tabIndex={open ? 0 : -1}>
        <span aria-hidden="true" />
      </button>
      <p className="caps text-accent">The Ellavoir List</p>
      <p className="list-invite-title">New pieces, first.</p>
      <p className="list-invite-text">
        Join the List for early access to each new piece, and your first order ships free.
      </p>
      {open ? <ListForm tone="light" /> : null}
    </aside>
  );
}

/** For a piece that has sold out: the client leaves an email and hears when it returns. */
export function NotifyForm({ title }: { title: string }) {
  const fetcher = useFetcher<Result>();
  const id = useId();
  const busy = fetcher.state !== "idle";
  const result = fetcher.data;

  return (
    <div className="notify">
      <p className="notify-status">
        <span aria-hidden="true" className="notify-dot" />
        Much loved, and coming back soon
      </p>
      {result?.ok ? (
        <p className="notify-done" role="status">
          Thank you. We will write to you the moment the {title} returns, and your first order
          ships free with <strong>{LIST_CODE}</strong>.
        </p>
      ) : (
        <fetcher.Form method="post" action="/api/list" className="list-form list-light">
          <input type="hidden" name="product" value={title} />
          <p className="notify-text">Leave your email and we will tell you first when it returns.</p>
          <label htmlFor={`${id}-email`} className="sr-only">
            Email address
          </label>
          <div className="list-field">
            <input
              id={`${id}-email`}
              type="email"
              name="email"
              required
              autoComplete="email"
              placeholder="Your email address"
            />
            <button type="submit" disabled={busy}>
              {busy ? "Saving…" : "Notify me"}
            </button>
          </div>
          {result && !result.ok ? (
            <p className="list-error" role="alert">
              {result.message}
            </p>
          ) : null}
        </fetcher.Form>
      )}
    </div>
  );
}
