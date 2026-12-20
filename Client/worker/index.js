// Runs on Cloudflare in front of the site and delivers the movie list,
// posters and trailers from /media. They come from Cloudflare's network
// instead of the backend, so they stay fast even while the backend is asleep.

const LIST_KEY = "site_cache/movies.json";
// How long to wait for the backend before showing the last saved list.
const LIST_WAIT = 1500;

const FOREVER = "public, max-age=31536000, immutable";

const notFound = () =>
    new Response("Not found", {
        status: 404,
        headers: { "cache-control": "no-store" },
    });

async function getMovies(env, ctx) {
    const fresh = fetch(`${env.API_ORIGIN}/api/movies`)
        .then(async (response) => {
            if (!response.ok) return null;

            const text = await response.text();
            return Array.isArray(JSON.parse(text)) ? text : null;
        })
        .catch(() => null);

    // Keep the newest list for the next time the backend is slow.
    ctx.waitUntil(
        fresh.then(async (text) => {
            if (!text) return;
            const saved = await env.MEDIA.get(LIST_KEY);
            if (saved && (await saved.text()) === text) return;
            await env.MEDIA.put(LIST_KEY, text);
        }).catch(() => {})
    );

    const reply = (body, source) =>
        new Response(body, {
            headers: {
                "content-type": "application/json; charset=utf-8",
                "cache-control": "no-store",
                "x-movies": source,
            },
        });

    const quick = await Promise.race([
        fresh,
        new Promise((resolve) => setTimeout(() => resolve(null), LIST_WAIT)),
    ]);
    if (quick) return reply(quick, "fresh");

    const saved = await env.MEDIA.get(LIST_KEY);
    if (saved) return reply(saved.body, "saved");

    const late = await fresh;
    return late
        ? reply(late, "fresh")
        : new Response("Movies are unavailable.", { status: 503 });
}

async function getPoster(env, ctx, id, size, version) {
    const key = `site_cache/posters/${id}-${size}-${version}.webp`;
    const headers = { "content-type": "image/webp", "cache-control": FOREVER };

    const saved = await env.MEDIA.get(key);
    if (saved) return new Response(saved.body, { headers });

    // First request for this picture: the backend makes it, then it is kept.
    const response = await fetch(
        `${env.API_ORIGIN}/api/movies/${id}/poster/${size}?v=${version}`
    );
    if (!response.ok || response.headers.get("content-type") !== "image/webp") {
        return notFound();
    }

    const image = await response.arrayBuffer();
    ctx.waitUntil(env.MEDIA.put(key, image).catch(() => {}));
    return new Response(image, { headers });
}

async function getTrailer(request, env, name) {
    const wantsRange = request.headers.has("range");
    let file;

    try {
        file = await env.MEDIA.get(`movie_trailers/${name}`, {
            range: wantsRange ? request.headers : undefined,
        });
    } catch {
        return new Response(null, { status: 416 });
    }
    if (!file) return notFound();

    const headers = new Headers();
    file.writeHttpMetadata(headers);
    headers.set("etag", file.httpEtag);
    headers.set("accept-ranges", "bytes");
    headers.set("cache-control", FOREVER);

    if (!wantsRange) {
        headers.set("content-length", String(file.size));
        return new Response(file.body, { headers });
    }

    // A browser can also ask for just the last part of a file ("suffix").
    const { suffix } = file.range;
    const offset = suffix ? Math.max(0, file.size - suffix) : file.range.offset ?? 0;
    const length = suffix ? file.size - offset : file.range.length ?? file.size - offset;
    headers.set("content-length", String(length));
    headers.set("content-range", `bytes ${offset}-${offset + length - 1}/${file.size}`);
    return new Response(file.body, { status: 206, headers });
}

export default {
    async fetch(request, env, ctx) {
        const url = new URL(request.url);
        const path = url.pathname;

        if (!path.startsWith("/media/")) return env.ASSETS.fetch(request);

        if (request.method !== "GET" && request.method !== "HEAD") {
            return new Response("Method not allowed", { status: 405 });
        }

        if (path === "/media/movies.json") return getMovies(env, ctx);

        const poster = path.match(/^\/media\/posters\/([a-f0-9]{24})\/(small|large)$/);
        const version = url.searchParams.get("v") || "";
        if (poster && /^[a-f0-9]{10}$/.test(version)) {
            return getPoster(env, ctx, poster[1], poster[2], version);
        }

        const trailer = path.match(/^\/media\/trailers\/([\w-]+\.\w{2,5})$/);
        if (trailer) return getTrailer(request, env, trailer[1]);

        return notFound();
    },
};
