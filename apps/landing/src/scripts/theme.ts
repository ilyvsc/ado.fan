const MODE_KEY = "theme";
const SONG_KEY = "song-theme";
const DEFAULT_SONG = "default";
const SYSTEM_DARK_QUERY = "(prefers-color-scheme: dark)";
const MOBILE_QUERY = "(max-width: 767px)";
const PREVIEW_DELAY_MS = 120;
const RESTORE_DELAY_MS = 100;

export function resolveDark(mode: string | null, systemDark: boolean): boolean {
  return mode === "dark" || (mode !== "light" && systemDark);
}

export function applyTheme(id: string, dark: boolean): void {
  const root = document.documentElement;
  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";
  if (id) {
    root.dataset.theme = id;
  } else {
    delete root.dataset.theme;
  }
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function save(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    return;
  }
}

function withoutTransitions(change: () => void): void {
  const style = document.createElement("style");
  style.textContent = "*,*::before,*::after{transition:none!important}";
  document.head.append(style);
  change();
  getComputedStyle(document.body).getPropertyValue("color");
  setTimeout(() => {
    style.remove();
  }, 1);
}

export function initThemeControls(): void {
  const system = matchMedia(SYSTEM_DARK_QUERY);
  const dialog = document.querySelector<HTMLDialogElement>("[data-theme-dialog]");
  const cards = [...document.querySelectorAll<HTMLElement>("[data-song-theme]")];
  const panels = document.querySelectorAll<HTMLElement>("[data-theme-panel]");
  const modes = document.querySelectorAll<HTMLElement>("[data-theme-mode]");
  let mode = read(MODE_KEY) ?? "system";
  let song = read(SONG_KEY);
  let timer: ReturnType<typeof setTimeout> | undefined;

  function apply(id: string | null = song): void {
    applyTheme(id ?? "", resolveDark(mode, system.matches));
  }

  function sync(): void {
    const active = cards.some((card) => card.dataset.songTheme === song)
      ? song
      : DEFAULT_SONG;
    for (const card of cards) {
      card.setAttribute("aria-pressed", String(card.dataset.songTheme === active));
    }
    for (const panel of panels) {
      panel.hidden = panel.dataset.themePanel !== active;
    }
    for (const button of modes) {
      button.setAttribute("aria-pressed", String(button.dataset.themeMode === mode));
    }
  }

  function reload(): void {
    mode = read(MODE_KEY) ?? "system";
    song = read(SONG_KEY);
    apply();
    sync();
  }

  function preview(id: string | null, delay: number): void {
    if (matchMedia(MOBILE_QUERY).matches) {
      return;
    }
    clearTimeout(timer);
    timer = setTimeout(() => {
      apply(id);
    }, delay);
  }

  for (const card of cards) {
    const id = card.dataset.songTheme ?? DEFAULT_SONG;
    card.addEventListener("mouseenter", () => {
      if (id !== song) {
        preview(id, PREVIEW_DELAY_MS);
      }
    });
    card.addEventListener("mouseleave", () => {
      preview(song, RESTORE_DELAY_MS);
    });
    card.addEventListener("click", () => {
      song = id;
      save(SONG_KEY, id);
      apply();
      sync();
      dialog?.close();
    });
  }

  for (const button of modes) {
    button.addEventListener("click", () => {
      mode = button.dataset.themeMode ?? "system";
      save(MODE_KEY, mode);
      withoutTransitions(apply);
      sync();
    });
  }

  dialog?.addEventListener("close", () => {
    clearTimeout(timer);
    apply();
  });
  dialog?.addEventListener("click", (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });

  document.addEventListener("click", (event) => {
    const path = event.composedPath();
    if (
      [...document.querySelectorAll("[data-theme-open]")].some((it) => path.includes(it))
    ) {
      dialog?.showModal();
    }
  });
  for (const trigger of document.querySelectorAll<HTMLElement>("[data-theme-open]")) {
    trigger.hidden = false;
  }

  system.addEventListener("change", () => {
    withoutTransitions(apply);
  });
  window.addEventListener("storage", (event) => {
    if (event.key === MODE_KEY) {
      reload();
    }
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) {
      reload();
    }
  });

  sync();
}
