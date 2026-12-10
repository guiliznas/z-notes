// GA4 do NoteZ. O ID é público (vai no HTML de qualquer site), então fica no código:
// nenhuma variável de ambiente nova. Só roda na web em produção; dentro do app desktop (Tauri)
// e em dev/testes não envia nada. Sem cookies de publicidade e sem conteúdo de nota nos eventos.
export const GA_MEASUREMENT_ID = "G-ZQ0V0TQ83W";

type Gtag = (...args: unknown[]) => void;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

export function analyticsEnabled(): boolean {
  if (!import.meta.env.PROD) return false;
  if (typeof window === "undefined") return false;
  if ("__TAURI_INTERNALS__" in window) return false;
  return true;
}

let started = false;

export function initAnalytics(): void {
  if (started || !analyticsEnabled()) return;
  started = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag("js", new Date());
  window.gtag("config", GA_MEASUREMENT_ID, {
    send_page_view: false,
    anonymize_ip: true,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
  document.head.appendChild(s);
}

/** Só o caminho da rota, sem ids de nota/pasta (privacidade). */
export function sanitizePath(pathname: string): string {
  return pathname
    .replace(/\/note\/[^/]+/, "/note/:id")
    .replace(/\/folder\/[^/]+/, "/folder/:id");
}

export function trackPageView(pathname: string): void {
  if (!started || !window.gtag) return;
  window.gtag("event", "page_view", {
    page_path: sanitizePath(pathname),
    page_location: window.location.origin + sanitizePath(pathname),
  });
}

export function trackEvent(name: string, params?: Record<string, string | number | boolean>): void {
  if (!started || !window.gtag) return;
  window.gtag("event", name, params);
}
