// Checkout: the governorate list is the official 27, offered once, with no duplicates.
export const name = "checkout";
export async function assert(page) {
  return page.evaluate(() => {
    const problems = [];
    let checks = 0;
    if (!/checkout/.test(location.hash)) return { problems, checks };
    const gov = [...document.querySelectorAll("select")].find((s) => /محافظ/.test(s.closest("label")?.textContent || ""));
    if (!gov) return { problems, checks };
    const names = [...gov.options].map((o) => o.textContent.trim()).filter(Boolean);
    checks++;
    if (names.length !== 28) problems.push("governorate options " + (names.length - 1));
    checks++;
    if (new Set(names).size !== names.length) problems.push("duplicate governorate");
    return { problems, checks };
  });
}
