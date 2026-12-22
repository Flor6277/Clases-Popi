import { metricsAllowed } from "./privacy";
import { SITE } from "@/config/site";
import { getAnalyticsPath, parseAnalyticsPayload, type AnalyticsPayload } from "./analytics-schema";

declare global {
    interface Window {
        dataLayer?: unknown[];
        gtag?: (...args: unknown[]) => void;
    }
}

export function sendAnalyticsEvent(payload: AnalyticsPayload) {
    if (metricsAllowed()) {
        const pathname = getAnalyticsPath(window.location.pathname);
        const event = parseAnalyticsPayload({ ...payload, pathname });
        if (event) deliver(event);
    }
}

function deliver(event: AnalyticsPayload) {
    const body = JSON.stringify(event);
    try {
        if (typeof window.gtag === "function") {
            window.gtag("event", event.event, {
                ...(event.event === "whatsapp_click"
                    ? { source: event.source }
                    : { value: event.value, rating: event.rating }),
                page_path: event.pathname,
                page_location: `${SITE.url}${event.pathname}`,
                page_referrer: "",
            });
        }
    } catch {
        // Optional analytics must not interfere with navigation or local metrics.
    }

    try {
        void fetch("/api/analytics/", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body,
            credentials: "omit",
            referrerPolicy: "strict-origin",
            redirect: "error",
            keepalive: true,
            signal: AbortSignal.timeout(5000),
        }).catch(() => undefined);
    } catch {
        // Unsupported APIs and blocked requests are non-fatal. No retries.
    }
}
