import { SITE } from "@/config/site";
import { NextResponse } from "next/server";
import { limitAnalyticsRequest } from "@/lib/analytics-rate-limit";
import { parseAnalyticsPayload } from "@/lib/analytics-schema";

const MAX_BODY_BYTES = 1024;
const BODY_TIMEOUT_MS = 5000;

class BodyError extends Error {
    constructor(readonly status: number) {
        super("Invalid analytics body");
    }
}

async function readBody(request: Request): Promise<unknown> {
    const length = request.headers.get("content-length");
    if (length !== null && (!/^\d+$/.test(length) || Number(length) > MAX_BODY_BYTES)) {
        throw new BodyError(413);
    }
    if (!request.body) {
        throw new BodyError(400);
    }

    const reader = request.body.getReader();
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
        return await Promise.race([
            (async () => {
                const chunks: Uint8Array[] = [];
                let size = 0;
                let chunk = await reader.read();
                while (!chunk.done) {
                    const value = chunk.value;
                    size += value.byteLength;
                    if (size > MAX_BODY_BYTES) throw new BodyError(413);
                    chunks.push(value);
                    chunk = await reader.read();
                }
                return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)));
            })(),
            new Promise<never>((_, reject) => {
                timer = setTimeout(() => reject(new BodyError(408)), BODY_TIMEOUT_MS);
            }),
        ]);
    } finally {
        clearTimeout(timer);
        // Do not wait for a slow sender to finish cancelling the stream.
        void reader.cancel().catch(() => undefined);
    }
}

function respond(status: number, retryAfter?: number) {
    return new NextResponse(null, {
        status,
        headers: {
            "Cache-Control": "no-store",
            "X-Robots-Tag": "noindex, nofollow",
            ...(retryAfter ? { "Retry-After": String(retryAfter) } : {}),
        },
    });
}

function isSameSiteRequest(request: Request) {
    const url = new URL(request.url);
    const host = request.headers.get("host") ?? url.host;
    const origin = request.headers.get("origin");
    const source = request.headers.get("sec-fetch-site");
    const local = process.env.VERCEL !== "1" &&
        /^(localhost|127\.0\.0\.1|\[::1\])(:\d{1,5})?$/.test(host);
    // No se confía en X-Forwarded-Host ni en un Host arbitrario.
    const allowed = local
        ? origin === `${url.protocol}//${host}`
        : origin === `https://${host}` && origin === SITE.url;
    return allowed && (!source || source === "same-origin") && !url.search;
}

function isJson(headers: Headers) {
    const type = headers.get("content-type") ?? "";
    return /^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(type) &&
        [null, "identity"].includes(headers.get("content-encoding"));
}

export async function POST(request: Request) {
    const retryAfter = limitAnalyticsRequest(request.headers);
    let status = 400;
    if (retryAfter) {
        status = 429;
    } else if (!isSameSiteRequest(request)) {
        status = 403;
    } else if (!isJson(request.headers)) {
        status = 415;
    } else {
        try {
            const payload = parseAnalyticsPayload(await readBody(request));
            if (payload) {
                console.info("popi_analytics", {
                    ...payload,
                    timestamp: new Date().toISOString(),
                });
                status = 204;
            }
        } catch (error) {
            if (error instanceof BodyError) status = error.status;
        }
    }
    return respond(status, retryAfter);
}
