// grove-proxy: serves the Grove Music mini-app on grove.lycorismomos.cv
// by transparently proxying to the production Worker on workers.dev
// (origin switched from grovemusic.kdns.fr on 2026-12-25).
// Deployed in the Cloudflare account that holds the lycorismomos.cv zone.
// The main domain and its VPN records are untouched.
const ORIGIN = "https://grovemusicb.numberpey1.workers.dev";

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const target = ORIGIN + url.pathname + url.search;

    const headers = new Headers(request.headers);
    headers.delete("host");
    headers.set("x-forwarded-host", url.host);
    headers.set("x-forwarded-proto", "https");

    const init = {
      method: request.method,
      headers,
      redirect: "manual",
    };
    if (request.method !== "GET" && request.method !== "HEAD") {
      init.body = request.body;
      init.duplex = "half";
    }

    const res = await fetch(target, init);

    // Rewrite absolute redirects that point at the origin host back to ours.
    const outHeaders = new Headers(res.headers);
    const loc = outHeaders.get("location");
    if (loc && loc.startsWith(ORIGIN)) {
      outHeaders.set("location", url.origin + loc.slice(ORIGIN.length));
    }
    // Keep cookies scoped to this host.
    const setCookie = outHeaders.get("set-cookie");
    if (setCookie) {
      outHeaders.set(
        "set-cookie",
        setCookie.replace(/;\s*Domain=[^;]+/gi, "")
      );
    }

    return new Response(res.body, {
      status: res.status,
      statusText: res.statusText,
      headers: outHeaders,
    });
  },
};
