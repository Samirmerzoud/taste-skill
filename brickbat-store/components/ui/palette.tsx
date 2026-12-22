"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { GAMES } from "@/lib/games";
import { money } from "@/lib/money";

/**
 * Cmd/Ctrl + K finds a game from anywhere. The list itself only exists
 * while the palette is open, so the static page stays quiet.
 */
export function Palette() {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const matches = GAMES.filter((game) =>
    `${game.title} ${game.line}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  const show = () => {
    setOpen(true);
    setQuery("");
    setActive(0);
  };
  const hide = () => {
    setOpen(false);
    dialogRef.current?.close();
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (dialogRef.current?.open) hide();
        else show();
      }
    };
    const onClick = (event: Event) => {
      if ((event.target as HTMLElement).closest("[data-open-palette]")) show();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("click", onClick);
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      dialog.showModal();
      requestAnimationFrame(() => inputRef.current?.focus());
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const go = (slug: string) => {
    hide();
    router.push(`/games/${slug}/`);
  };

  return (
    <dialog
      ref={dialogRef}
      className="palette"
      aria-label="Find a game"
      onClose={() => setOpen(false)}
      onClick={(event) => {
        if (event.target === dialogRef.current) hide();
      }}
    >
      <div className="palettePanel">
        <input
          ref={inputRef}
          type="search"
          placeholder="Find a game"
          aria-label="Find a game"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setActive((index) => Math.min(index + 1, matches.length - 1));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActive((index) => Math.max(index - 1, 0));
            } else if (event.key === "Enter" && matches[active]) {
              event.preventDefault();
              go(matches[active].slug);
            } else if (event.key === "Escape") {
              hide();
            }
          }}
        />
        {matches.length > 0 ? (
          <ul>
            {matches.map((game, index) => (
              <li key={game.slug}>
                <a
                  href={`/games/${game.slug}/`}
                  data-active={index === active || undefined}
                  onClick={(event) => {
                    event.preventDefault();
                    go(game.slug);
                  }}
                >
                  {game.title}
                  <span>{money(game.price * 100)}</span>
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p>No game by that name. Try another word.</p>
        )}
      </div>
    </dialog>
  );
}
