// Only public pages and fixed UI labels belong in analytics, never arbitrary URLs.
export const ANALYTICS_PATHS = [
    "/",
    "/clases-matematica-secundaria-san-juan/",
    "/ingreso-preuniversitarios-unsj/",
    "/ingreso-universitario-matematica/",
    "/clases-matematica-online/",
] as const;

const WHATSAPP_SOURCES = new Set([
    "hero",
    "navbar_desktop",
    "navbar_mobile",
    "floating_button",
    "footer",
    "contact_section",
    ...ANALYTICS_PATHS.slice(1).flatMap((path) => {
        const slug = path.slice(1, -1);
        return [`service_${slug}`, `service_cta_${slug}`];
    }),
]);

export type VitalEvent = "web_vital_cls" | "web_vital_inp" | "web_vital_lcp";
export type VitalRating = "good" | "needs-improvement" | "poor";

export type AnalyticsPayload =
    | { event: "whatsapp_click"; source: string; pathname: string }
    | { event: VitalEvent; pathname: string; value: number; rating: VitalRating };

export function getAnalyticsPath(pathname: string): string | null {
    const path = pathname.endsWith("/") ? pathname : `${pathname}/`;
    return ANALYTICS_PATHS.find((allowed) => allowed === path) ?? null;
}

export function parseAnalyticsPayload(input: unknown): AnalyticsPayload | null {
    let payload: AnalyticsPayload | null = null;
    if (input && typeof input === "object" && !Array.isArray(input)) {
        const { event, pathname, source, value, rating } = input as Record<string, unknown>;
        const keys = Object.keys(input);
        if (typeof pathname === "string" && ANALYTICS_PATHS.some((path) => path === pathname)) {
            if (event === "whatsapp_click" &&
                keys.length === 3 && keys.every((key) => ["event", "source", "pathname"].includes(key)) &&
                typeof source === "string" && WHATSAPP_SOURCES.has(source)) {
                payload = { event, source, pathname };
            } else if ((event === "web_vital_cls" || event === "web_vital_inp" || event === "web_vital_lcp") &&
                keys.length === 4 && keys.every((key) => ["event", "pathname", "value", "rating"].includes(key)) &&
                typeof value === "number" && Number.isFinite(value) && value >= 0 &&
                value <= (event === "web_vital_cls" ? 100 : 3_600_000) &&
                (rating === "good" || rating === "needs-improvement" || rating === "poor")) {
                payload = { event, pathname, value, rating };
            }
        }
    }
    return payload;
}
