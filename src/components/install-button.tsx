"use client";

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

// The browser's install prompt event (Chromium only). Not in the standard TS lib.
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function isStandalone() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    // iOS Safari
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function InstallButton() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    // Already installed / running as an app → never show the button.
    if (isStandalone()) return;

    const onPrompt = (e: Event) => {
      e.preventDefault(); // stop Chrome's mini-infobar; we show our own button
      setDeferred(e as BeforeInstallPromptEvent);
      setHidden(false);
    };
    const onInstalled = () => {
      setDeferred(null);
      setHidden(true);
    };

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (hidden || !deferred) return null;

  const install = async () => {
    await deferred.prompt();
    const choice = await deferred.userChoice;
    // Either way the prompt can only be used once.
    setDeferred(null);
    if (choice.outcome === "accepted") setHidden(true);
  };

  return (
    <div className="mb-4 flex items-center gap-3 rounded-2xl bg-gradient-to-r from-gold-bright to-gold p-1 pl-4 text-background shadow-[0_0_24px_-6px_var(--gold)]">
      <Download className="size-5 shrink-0" />
      <div className="min-w-0 flex-1 py-1">
        <p className="text-sm font-semibold leading-tight">Install Aurum</p>
        <p className="text-[11px] leading-tight opacity-80">Add to your device for push alerts</p>
      </div>
      <button
        type="button"
        onClick={install}
        className="rounded-xl bg-background/90 px-4 py-2 text-sm font-semibold text-foreground"
      >
        Install
      </button>
      <button
        type="button"
        onClick={() => setHidden(true)}
        aria-label="Dismiss"
        className="rounded-lg p-2 text-background/70"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}
