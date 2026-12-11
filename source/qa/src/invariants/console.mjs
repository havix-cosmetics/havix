// Console and network: no console error, no page error, no failed request beyond the known
// missing-product fallback (the dev server answers an unknown path with index.html).
export const name = "console";
export function makeCollector(page) {
  const state = { console: [], page: [], failed: [] };
  page.on("console", (m) => { if (m.type() === "error") state.console.push(m.text().slice(0, 140)); });
  page.on("pageerror", (e) => state.page.push(String(e).slice(0, 140)));
  page.on("requestfailed", (r) => state.failed.push(r.url() + " :: " + ((r.failure() && r.failure().errorText) || "")));
  page.on("response", (r) => { if (r.status() >= 400) state.failed.push(r.url() + " :: " + r.status()); });
  return {
    reset() { state.console = []; state.page = []; state.failed = []; },
    assert() {
      const known = (u) => /\.(js|css)/.test(u) && /\/p\/\d+\.html/.test(u);
      const problems = [
        ...state.console.map((t) => "console: " + t),
        ...state.page.map((t) => "pageerror: " + t),
        ...state.failed.filter((u) => !known(u)).map((u) => "failed request: " + u),
      ];
      return { problems, checks: 1 };
    },
  };
}
