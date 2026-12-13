// A product page that no longer exists has to stop being served.
//
// The static host keeps its own copy of a file once it has served it, and a deployment that
// deletes the file does not evict that copy: on 2026-12-13 a product removed from the catalogue
// kept answering 200 from the edge while the file itself was gone (the same address with a
// throwaway query string answered 404, so the origin was right and the copy was not).
//
// So this route decides before that copy can be reached. It reads the same catalogue the order
// function prices from — regenerated on every deploy, before Pages builds these functions — and
// answers a real 404 page when the id is not in it. A product that is in the catalogue is served
// by the asset server exactly as before.
import catalogue from "../../api/catalogue.json";

const IDS = new Set((catalogue.products || []).map((p) => p.id));

async function answer(context) {
  const { params, request, env } = context;
  const url = new URL(request.url);
  const raw = String(params.id || "");

  // /p/1.html is the file name; the host used to 308 it to the clean address
  if (raw.endsWith(".html")) {
    return new Response(null, {
      status: 308,
      headers: { location: "/p/" + raw.slice(0, -5) + url.search },
    });
  }

  const id = Number(raw);
  if (Number.isInteger(id) && IDS.has(id)) return env.ASSETS.fetch(request);

  const page = await env.ASSETS.fetch(new URL("/404.html", url.origin).toString());
  return new Response(page.body, {
    status: 404,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

export const onRequestGet = answer;
export const onRequestHead = answer;
