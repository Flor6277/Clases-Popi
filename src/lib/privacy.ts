import { SITE } from "@/config/site";

// La autorización para métricas locales no autoriza una futura alta de GA4.
export const consentKey = "popi-metrics-v1";
export const consentValue = SITE.googleAnalyticsId || "local";

export function metricsAllowed() {
    let enabled = false;
    try {
        enabled = window.localStorage.getItem(consentKey) === consentValue;
    } catch {
        // Ante cualquier duda, las métricas permanecen desactivadas.
    }
    return enabled;
}

export function stopGoogleAnalytics() {
    const id = SITE.googleAnalyticsId;
    if (id) {
        Object.assign(window, { [`ga-disable-${id}`]: true });
        for (const part of document.cookie.split(";")) {
            const name = part.trim().split("=")[0];
            if (/^_ga(?:_[A-Za-z0-9]+)?$/.test(name)) {
                document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax`;
                document.cookie = `${name}=; Max-Age=0; Path=/; Domain=${location.hostname}; SameSite=Lax`;
            }
        }
    }
}
