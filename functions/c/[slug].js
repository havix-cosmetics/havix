// The same rule as /p/<id>, for categories: a category that is no longer in the catalogue must
// stop being served, and the host's own copy of a page it served once outlives the deployment
// that deleted it. api/categories.json is written by the build from the same list the category
// pages are generated from, so this route and the pages can never disagree.
import slugs from "../../api/categories.json";

const KNOWN = new Set(slugs);

async function answer(context) {
  const { params, request, env } = context;
  const url = new URL(request.url);
  const raw = String(params.slug || "");

  if (raw.endsWith(".html")) {
    return new Response(null, {
      status: 308,
      headers: { location: "/c/" + raw.slice(0, -5) + url.search },
    });
  }

  let slug = raw;
  try {
    slug = decodeURIComponent(raw);
  } catch (e) {
    slug = raw;
  }
  if (KNOWN.has(raw) || KNOWN.has(slug)) return env.ASSETS.fetch(request);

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
