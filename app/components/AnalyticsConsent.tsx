"use client";

import {
  readGlobalPrivacyControl,
  type AnalyticsConsent,
} from "@einblick/analytics";
import { Analytics, useStoredAnalyticsConsent } from "@einblick/analytics/next";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";

import { OPEN_PRIVACY_SETTINGS_EVENT } from "@/app/lib/privacy-settings";

const STORAGE_KEY = "z57-analytics-consent-v1";

type StoredDecision = Exclude<AnalyticsConsent, "unknown">;
type ConsentView = "banner" | "preferences" | null;

/** Global Privacy Control does not change while the page is open. */
const subscribeNever = () => () => {};

export default function AnalyticsConsentManager() {
  // The package hook owns storage under the key decisions have always used,
  // so returning visitors keep theirs. It also follows other tabs and keeps a
  // decision in memory for the visit when the browser refuses to store it.
  const [consent, setConsent, isReady] = useStoredAnalyticsConsent({
    storageKey: STORAGE_KEY,
  });
  const globalPrivacyControl = useSyncExternalStore(
    subscribeNever,
    readGlobalPrivacyControl,
    () => false,
  );
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [draftAnalytics, setDraftAnalytics] = useState(false);

  // The banner follows the stored decision: it shows until there is one. Only
  // the preferences are opened and closed by hand. `unknown` also means the
  // decision has not been read yet, so both wait for `isReady` below.
  const view: ConsentView = preferencesOpen
    ? "preferences"
    : consent === "unknown"
      ? "banner"
      : null;
  const setView = (next: ConsentView) =>
    setPreferencesOpen(next === "preferences");

  const saveDecision = (decision: StoredDecision) => {
    setConsent(globalPrivacyControl ? "denied" : decision);
    setDraftAnalytics(decision === "granted");
    setView(null);
  };

  const openPreferences = () => {
    setDraftAnalytics(consent === "granted" && !globalPrivacyControl);
    setView("preferences");
  };

  useEffect(() => {
    const handleOpenPreferences = () => {
      setDraftAnalytics(consent === "granted" && !globalPrivacyControl);
      setView("preferences");
    };

    window.addEventListener(OPEN_PRIVACY_SETTINGS_EVENT, handleOpenPreferences);

    return () => {
      window.removeEventListener(
        OPEN_PRIVACY_SETTINGS_EVENT,
        handleOpenPreferences,
      );
    };
  }, [consent, globalPrivacyControl]);

  return (
    <>
      <Analytics
        consent={globalPrivacyControl ? "denied" : consent}
        respectGlobalPrivacyControl
      />

      {isReady && view === "banner" ? (
        <section
          aria-label="Datenschutz-Einstellungen"
          aria-live="polite"
          className="fixed inset-x-0 bottom-[var(--einblick-editor-bottom-offset,0px)] z-[100] w-full border-t border-foreground bg-background p-5 md:p-6"
          data-einblick-chrome
        >
          <div className="mx-auto w-full max-w-4xl">
            <h2 className="text-sub">
              Privatsphäre und Datenschutz
            </h2>
            <p className="mt-3 max-w-2xl">
              Wir verwenden notwendige lokale Speicherung, um deine Auswahl zu
              merken. Eine optionale cookieless Reichweitenmessung wird erst
              nach deiner Zustimmung aktiviert. Ohne Entscheidung bleibt jede
              optionale Verarbeitung pausiert. Mehr dazu im{" "}
              <Link
                className="underline underline-offset-4"
                href="/datenschutz"
              >
                Datenschutz
              </Link>
              .
            </p>
            {globalPrivacyControl ? (
              <p className="mt-3 border border-foreground px-4 py-3">
                Dein Browser sendet Global Privacy Control. Deshalb bleibt die
                Reichweitenmessung unabhängig von der Auswahl deaktiviert.
              </p>
            ) : null}
            <div className="mt-5 grid gap-2 sm:grid-cols-3">
              <button
                className="border border-foreground px-4 py-2.5 font-medium transition-colors hover:bg-foreground hover:text-background"
                onClick={() => saveDecision("denied")}
                type="button"
              >
                Ablehnen
              </button>
              <button
                className="border border-foreground px-4 py-2.5 font-medium transition-colors hover:bg-foreground hover:text-background"
                onClick={openPreferences}
                type="button"
              >
                Anpassen
              </button>
              <button
                className="border border-foreground bg-foreground px-4 py-2.5 font-medium text-background transition-colors hover:bg-lime hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
                disabled={globalPrivacyControl}
                onClick={() => saveDecision("granted")}
                type="button"
              >
                Alle akzeptieren
              </button>
            </div>
          </div>
        </section>
      ) : null}

      {isReady && view === "preferences" ? (
        <section
          aria-label="Individuelle Datenschutz-Einstellungen"
          aria-live="polite"
          className="fixed inset-x-0 bottom-[var(--einblick-editor-bottom-offset,0px)] z-[100] w-full border-t border-foreground bg-background p-5 md:p-6"
          data-einblick-chrome
        >
          <div className="mx-auto w-full max-w-4xl">
            <p>
              Datenschutz-Einstellungen
            </p>
            <h2 className="mt-2 text-sub">
              Auswahl anpassen
            </h2>
            <div className="mt-5 divide-y divide-foreground/25 border-y border-foreground/25">
              <div className="flex items-start justify-between gap-5 py-4">
                <div>
                  <h3 className="font-medium">Notwendige Speicherung</h3>
                  <p className="mt-1">
                    Speichert nur deine Auswahl in diesem Browser. Sie ist für
                    die Verwaltung und den Widerruf deiner Entscheidung
                    erforderlich.
                  </p>
                </div>
                <input
                  aria-label="Notwendige Speicherung immer aktiv"
                  checked
                  className="mt-1 h-5 w-5 shrink-0 accent-foreground"
                  disabled
                  readOnly
                  type="checkbox"
                />
              </div>
              <div className="flex items-start justify-between gap-5 py-4">
                <div>
                  <h3 className="font-medium">Einblick Analytics</h3>
                  <p className="mt-1">
                    Cookieless und pseudonymisiert. Hilft uns, Aufrufe und die
                    Nutzung der Website zu verstehen.
                  </p>
                  {globalPrivacyControl ? (
                    <p className="mt-2 font-medium">
                      Durch Global Privacy Control deaktiviert.
                    </p>
                  ) : null}
                </div>
                <input
                  aria-label="Einblick Analytics erlauben"
                  checked={draftAnalytics && !globalPrivacyControl}
                  className="mt-1 h-5 w-5 shrink-0 accent-foreground"
                  disabled={globalPrivacyControl}
                  onChange={(event) => setDraftAnalytics(event.target.checked)}
                  type="checkbox"
                />
              </div>
            </div>
            <div className="mt-5 grid gap-2 sm:grid-cols-3">
              <button
                className="border border-foreground px-4 py-2.5 font-medium transition-colors hover:bg-foreground hover:text-background"
                onClick={() => saveDecision("denied")}
                type="button"
              >
                Alle ablehnen
              </button>
              <button
                className="border border-foreground px-4 py-2.5 font-medium transition-colors hover:bg-foreground hover:text-background"
                onClick={() => setView(consent === "unknown" ? "banner" : null)}
                type="button"
              >
                Zurück
              </button>
              <button
                className="border border-foreground bg-foreground px-4 py-2.5 font-medium text-background transition-colors hover:bg-lime hover:text-foreground"
                onClick={() =>
                  saveDecision(draftAnalytics ? "granted" : "denied")
                }
                type="button"
              >
                Auswahl speichern
              </button>
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
