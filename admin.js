// HAVIX admin. Edits products.json (and uploads product images) through the GitHub Contents API.
// Every write goes through commit(): it works on a copy, sends it with the file's current sha,
// and only replaces the local data when GitHub accepted it. A sha conflict (the file changed
// somewhere else) reloads the newest file and asks you to repeat the change, so nothing is
// silently overwritten and the screen never shows data that was not saved.
import { latinizeDeep, toLatinDigits } from "./digits.js";
import { removeProduct } from "./catalogue-edit.js";
import { activityRecord, campaignLive, campaignProblem, campaignRecord, durationWindow, linesOf, offersOf, resolveProducts, scheduleLabel, scheduleOn, scheduleStamp, validateActivity, validateCampaign } from "./pricing.js";

const OWNER = "havix-cosmetics";
const REPO = "havix";
// The branch Cloudflare Pages builds from. /admin writes here so a price edit reaches the live
// site; change this line if the site is ever built from another branch.
const BRANCH = "rebuild-from-source";
const DATA_PATH = "products.json";
const API = "https://api.github.com";
const TOKEN_KEY = "havix-admin-token";
const REMEMBER_DAYS = 7;

let token = "";
let data = null; // contents of products.json
let sha = null; // blob sha of products.json
let editing = null; // product being edited (a copy)
let editingIndex = -1;
let newImage = null;

const $ = (id) => document.getElementById(id);
const show = (id) => $(id).classList.remove("hidden");
const hide = (id) => $(id).classList.add("hidden");

// ---- token storage ------------------------------------------------------
// Default: this tab only (sessionStorage, gone when the tab closes).
// "Remember me": localStorage with an expiry, so it is not kept for the full token life.
function loadToken() {
  const session = sessionStorage.getItem(TOKEN_KEY);
  if (session) return session;
  try {
    const saved = JSON.parse(localStorage.getItem(TOKEN_KEY) || "null");
    if (saved && saved.token && saved.until > Date.now()) return saved.token;
  } catch {}
  localStorage.removeItem(TOKEN_KEY);
  return "";
}
function storeToken(value, remember) {
  clearToken();
  if (remember) {
    localStorage.setItem(TOKEN_KEY, JSON.stringify({ token: value, until: Date.now() + REMEMBER_DAYS * 864e5 }));
  } else {
    sessionStorage.setItem(TOKEN_KEY, value);
  }
}
function clearToken() {
  sessionStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(TOKEN_KEY);
}

let statusAction = null;
function say(message, isError) {
  const el = $("status");
  el.textContent = message;
  if (statusAction && statusAction.message === message) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-ghost";
    btn.style.marginInlineStart = "10px";
    btn.textContent = statusAction.label;
    btn.addEventListener("click", statusAction.run);
    el.appendChild(btn);
  } else if (statusAction) {
    statusAction = null;
  }
  el.className = "status on" + (isError ? " err" : "");
  clearTimeout(say.timer);
  // A failure stays on screen until something else is said: a message that disappears while the
  // editor is still open reads as "nothing happened", which is how a missing photo looked like a
  // save that silently did nothing.
  say.timer = isError ? null : setTimeout(() => (el.className = "status"), 4000);
}

// A message with a way out of it: used when the key expires, so he is not left reading
// "make a new key" with no button to the sign-in screen.
// say() is called from several catch blocks with the same message, so the way out is kept
// here and re-attached whenever that message is shown again.
function sayAction(message, label, run) {
  statusAction = { message, label, run };
  say(message, true);
}

class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function api(path, options = {}) {
  const response = await fetch(API + path, {
    ...options,
    cache: "no-store",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: "Bearer " + token,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(options.headers || {}),
    },
  });
  if (response.status === 401) {
    clearToken();
    token = "";
    // GitHub answers 401 with "Bad credentials" for a wrong key, a key without the repo, and an
    // expired one. Only the word "expired" in the body is proof; anything else is not expiry.
    let body = "";
    try {
      body = await response.clone().text();
    } catch {}
    const expired = /expired/i.test(body);
    const text = expired
      ? "انتهت صلاحية المفتاح. اعمل مفتاح جديد بنفس الخطوات وادخل تاني."
      : "المفتاح غلط أو مش معاه صلاحية على الريبو (Contents: Read and write). اعمل مفتاح جديد وادخل تاني.";
    const err = new ApiError(text, 401);
    err.expired = expired;
    sayAction(err.message, "ادخل من جديد", () => {
      clearToken();
      location.reload();
    });
    throw err;
  }
  if (!response.ok) {
    let detail = String(response.status);
    try {
      const body = await response.json();
      if (body && body.message) detail += " — " + body.message;
    } catch {}
    throw new ApiError(detail, response.status);
  }
  return response.status === 204 ? null : response.json();
}

const b64encode = (text) => {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
};
const b64decode = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, "")), (c) => c.charCodeAt(0)));

// ---- load / save --------------------------------------------------------
// read the catalogue file as it is on the branch right now
async function readFile() {
  const file = await api(`/repos/${OWNER}/${REPO}/contents/${DATA_PATH}?ref=${BRANCH}`);
  return { sha: file.sha, parsed: JSON.parse(b64decode(file.content)) };
}

// every save works on this shape, whichever copy it came from
function normalizeFile(parsed) {
  parsed.products = Array.isArray(parsed.products) ? parsed.products : [];
  parsed.categories = Array.isArray(parsed.categories) ? parsed.categories : [];
  // several campaigns can run at once; an older file carried one, so fold it into the list
  // instead of dropping it. Dropping it left products marked offerBy:"campaign" with no
  // campaign behind them, and the discount vanished from the site on the next save.
  parsed.campaigns = Array.isArray(parsed.campaigns) ? parsed.campaigns : [];
  if (parsed.campaign && typeof parsed.campaign === "object") {
    const legacy = parsed.campaign;
    const known = parsed.campaigns.some((c) => c && String(c.id) === String(legacy.id));
    if (legacy.active !== false && !known) parsed.campaigns.push(legacy);
  }
  parsed.offers = offersOf(parsed);
  delete parsed.campaign;
  return parsed;
}

async function load() {
  const file = await readFile();
  sha = file.sha;
  data = normalizeFile(file.parsed);
  render();
}

// A category with no product in it is not a section: it is dropped on every save, from the
// finished file, so adding the first product to a new one keeps it and deleting that product
// takes it away.
function dropEmptyCategories(next) {
  if (!Array.isArray(next.categories)) return;
  const used = new Set((next.products || []).map((p) => (p ? p.cat : "")).filter(Boolean));
  next.categories = next.categories.filter((c) => used.has(c));
}

async function commit(mutate, message) {
  // A save reads the file as it is on the branch and applies the change to THAT copy, never to the
  // tab's memory. Before, a tab left open for a while wrote its old fields back over whatever had
  // been saved since (that is how a switched-off strip came back on).
  // whatever keyboard he used, the file is written with Latin digits only: the whole
  // document passes through the converter after the change and before the write
  const writeOnce = async () => {
    const file = await readFile();
    const next = latinizeDeep(normalizeFile(file.parsed));
    mutate(next);
    dropEmptyCategories(next);
    const saved = latinizeDeep(next);
    saved.updated = new Date().toISOString().slice(0, 10);
    const result = await api(`/repos/${OWNER}/${REPO}/contents/${DATA_PATH}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, content: b64encode(JSON.stringify(saved, null, 1) + "\n"), sha: file.sha, branch: BRANCH }),
    });
    return { saved, sha: result.content.sha };
  };
  let written;
  try {
    written = await writeOnce();
  } catch (error) {
    if (error.status !== 409 && error.status !== 422) throw error;
    // someone else wrote between our read and our write: read again, apply again, write again
    try {
      written = await writeOnce();
    } catch (again) {
      if (again.status !== 409 && again.status !== 422) throw again;
      await load().catch(() => {});
      throw new Error("الملف اتغير من مكان تاني، جرب تاني.");
    }
  }
  sha = written.sha;
  data = written.saved;
  render();
}

function encode(source, max) {
  const w = source.naturalWidth || source.width;
  const h = source.naturalHeight || source.height;
  const scale = Math.min(1, max / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  canvas.getContext("2d").drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/webp", 0.82).split(",")[1];
}
// A photo straight off a phone can be 4000px and, on an iPhone, HEIC. Try the browser's own
// decoder first, then an <img>, which reads a few more formats, and say plainly when neither
// can open it instead of failing with a browser error in English.
async function decodePhoto(file) {
  try {
    return await createImageBitmap(file);
  } catch (e) {}
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = url;
    });
    return img;
  } catch (e) {
    throw new Error("المتصفح مش قادر يفتح الصورة دي. جرّب صورة JPG أو PNG، أو صوّرها من الكاميرا تاني.");
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 15000);
  }
}
// Two files per picture: the big one for the product page, a 400px one for the cards and the
// cart. A card never needs 1000px, and the list is 109 pictures long.
async function uploadImage(id, file) {
  const bitmap = await decodePhoto(file);
  const stamp = Date.now();
  const full = `products/custom/p${id}-${stamp}.webp`;
  const thumb = `products/custom/p${id}-${stamp}-thumb.webp`;
  for (const [path, max] of [
    [full, 1000],
    [thumb, 400],
  ]) {
    await api(`/repos/${OWNER}/${REPO}/contents/${path}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "admin: product image " + id, content: encode(bitmap, max), branch: BRANCH }),
    });
  }
  return { img: full, thumb };
}

// ---- product list -------------------------------------------------------
const money = (n) => Number(n).toLocaleString("en-US");

// Same rules as the site's search: أإآا, ة/ه, ى/ي, tashkeel and Arabic digits are all the
// same letter, so «كافيار» finds «كافيــار» and «مكواة» finds «مكواه».
const DIGITS = "٠١٢٣٤٥٦٧٨٩";
function normalizeArabic(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/\u0640/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/[ىئ]/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/[٠-٩]/g, (d) => String(DIGITS.indexOf(d)))
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
function matchesQuery(hay, query) {
  const words = normalizeArabic(query).split(" ").filter(Boolean);
  return words.every((w) => hay.includes(w) || (w.length > 3 && w.startsWith("ال") && hay.includes(w.slice(2))));
}

function render() {
  const query = ($("search").value || "").trim();
  const list = $("list");
  list.replaceChildren();
  const shown = data.products.filter(
    (p) =>
      !query ||
      matchesQuery(normalizeArabic([p.name, p.latin, p.cat, p.size].filter(Boolean).join(" ")), query),
  );
  $("count").textContent = `${data.products.length} منتج، بتشوف ${shown.length}`;
  for (const product of shown) {
    const li = document.createElement("li");
    li.className = "item";
    const img = document.createElement("img");
    img.alt = "";
    img.loading = "lazy";
    img.src = product.thumb || product.img || "";
    const box = document.createElement("div");
    const name = document.createElement("div");
    name.className = "name";
    name.textContent = product.name;
    const meta = document.createElement("div");
    meta.className = "meta";
    meta.textContent =
      (product.cat || "") +
      (product.price != null ? " · " + money(product.price) + " ج.م" : "") +
      (product.offer != null ? " · بعد الخصم " + money(product.offer) : "") +
      (product.needsPhoto ? " · ناقص صورة" : "");
    box.append(name, meta);
    const actions = document.createElement("div");
    actions.className = "acts";
    const button = document.createElement("button");
    button.className = "btn btn-ghost";
    button.type = "button";
    button.textContent = "تعديل";
    button.addEventListener("click", () => openEditor(data.products.indexOf(product)));
    const del = document.createElement("button");
    del.className = "btn btn-danger";
    del.type = "button";
    del.textContent = "حذف";
    del.addEventListener("click", () => armRowDelete(actions, product));
    actions.append(button, del);
    li.append(img, box, actions);
    list.append(li);
  }
  renderCampaignState();
}

// Deleting a product from its row: the first press asks, the second one does it, and
// «إلغاء» puts the row back exactly as it was. Nothing is removed until the second press.
function armRowDelete(actions, product) {
  if (actions.dataset.armed === "1") return;
  actions.dataset.armed = "1";
  const kept = [...actions.children];
  actions.replaceChildren();
  const yes = document.createElement("button");
  yes.className = "btn btn-danger armed";
  yes.type = "button";
  yes.textContent = "متأكد؟ حذف نهائي";
  const no = document.createElement("button");
  no.className = "btn btn-ghost";
  no.type = "button";
  no.textContent = "إلغاء";
  const disarm = () => {
    clearTimeout(timer);
    actions.dataset.armed = "";
    actions.replaceChildren(...kept);
  };
  const timer = setTimeout(disarm, 15000);
  no.addEventListener("click", () => {
    disarm();
    say("مفيش حاجة اتغيرت.");
  });
  yes.addEventListener("click", async () => {
    clearTimeout(timer);
    yes.disabled = true;
    no.disabled = true;
    try {
      await commit((next) => Object.assign(next, removeProduct(next, product.id)), "admin: delete product " + product.id);
      say("اتحذف نهائي: " + product.name);
    } catch (error) {
      say("الحذف فشل: " + error.message, true);
      disarm();
    }
  });
  actions.append(yes, no);
}

function fillCategories(select, selected) {
  select.replaceChildren();
  for (const name of data.categories) {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    select.append(option);
  }
  if (selected) select.value = selected;
}

// ---- product editor -----------------------------------------------------
function nextProductId() {
  // never reuse an id, even after deleting the newest product: /p/ID links and carts use it
  return Math.max(0, data.lastId || 0, ...data.products.map((p) => p.id)) + 1;
}

function openEditor(index) {
  editingIndex = index;
  editing =
    index >= 0
      ? { ...data.products[index] }
      : { id: nextProductId(), name: "", cat: data.categories[0] || "", price: null, size: null, img: "", thumb: "", note: "" };
  newImage = null;
  $("editorTitle").textContent = index >= 0 ? "تعديل منتج" : "منتج جديد";
  $("fName").value = editing.name || "";
  fillCategories($("fCat"), editing.cat);
  $("fNewCat").value = "";
  $("fPrice").value = editing.price ?? "";
  // only his own hand price goes in this field. A price that a campaign produced must never
  // be loaded here, because saving it back would turn a live campaign into a permanent pin.
  $("fWas").value =
    editing.handOffer ?? (editing.offerBy === "campaign" ? "" : editing.offer ?? "");
  renderPriceSource();
  $("fSize").value = editing.size || "";
  // the dropdown cannot show "no stock value", so remember what it was showing: a product saved
  // with the field untouched keeps the value it already had (null stays null)
  $("fStock").value = editing.stock || "متوفر";
  $("fStock").dataset.orig = $("fStock").value;
  $("fNote").value = editing.note || "";
  $("fFeatures").value = (editing.features || []).join("\n");
  $("fUsage").value = (editing.usage || []).join("\n");
  $("fImage").value = "";
  $("fImageName").textContent = editing.needsPhoto
    ? "ناقص صورة — الصورة الحالية هي شعار HAVIX"
    : "مفيش صورة مختارة";
  $("preview").src = editing.img || "";
  $("preview").style.display = editing.img ? "block" : "none";
  $("deleteProduct").classList.toggle("hidden", index < 0);
  resetDeleteButton();
  hide("app");
  show("editor");
  window.scrollTo({ top: 0 });
}

function closeEditor() {
  hide("editor");
  show("app");
  editing = null;
  editingIndex = -1;
  newImage = null;
  resetDeleteButton();
}

// one point per line; an empty box removes the field from the product entirely
function noteLines(value, key) {
  const list = String(value || "")
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
  return { [key]: list.length ? list : null };
}
function readNumber(id, label) {
  // he can type ١٠٠٠ or 1000; both mean the same price
  const raw = toLatinDigits($(id).value.trim()).replace(/[٬,\s]/g, "");
  if (raw === "") return { value: null };
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0 || !Number.isInteger(value)) return { error: `${label}: اكتب رقم صحيح من غير كسور` };
  return { value };
}

$("saveProduct").addEventListener("click", async () => {
  if (!editing) return;
  const name = $("fName").value.trim();
  if (!name) return say("اكتب اسم المنتج", true);
  const price = readNumber("fPrice", "السعر");
  const offer = readNumber("fWas", "السعر بعد الخصم");
  if (price.error || offer.error) return say(price.error || offer.error, true);
  if (offer.value != null && price.value == null) return say("اكتب السعر قبل الخصم الأول", true);
  if (offer.value != null && offer.value >= price.value) return say("السعر بعد الخصم لازم يكون أقل من السعر قبل الخصم", true);
  if (offer.value === 0) return say("السعر بعد الخصم لازم يكون أكبر من صفر", true);
  if (price.value == null) return say("اكتب سعر المنتج. المنتج من غير سعر بيكسر صفحة الطلب.", true);
  if (price.value === 0) return say("السعر لازم يكون أكبر من صفر.", true);

  const newCat = $("fNewCat").value.trim();
  const cat = newCat || $("fCat").value;
  if (!cat) return say("اختار القسم", true);
  let product = {
    ...editing,
    name,
    cat,
    price: price.value,
    offer: offer.value,
    size: $("fSize").value.trim() || null,
    stock:
      $("fStock").dataset.orig === $("fStock").value
        ? editing.stock ?? null
        : $("fStock").value || null,
    note: $("fNote").value.trim() || null,
    ...noteLines($("fFeatures").value, "features"),
    ...noteLines($("fUsage").value, "usage"),
  };
  // what he types in «السعر بعد الخصم» is the product's own offer; a campaign may beat it,
  // and the bigger discount is what the customer pays. Nothing is ever stacked. offerBy and
  // offerCampaign stay untouched here: resolveProducts recomputes them from the live lines,
  // so opening a discounted product and pressing save leaves the campaign alone.
  product.handOffer = offer.value;
  product = resolveProducts([product], linesOf(data || {}))[0];
  if (product.handOffer == null) delete product.handOffer;
  // an empty box means the block does not exist on the page, so the field goes away too
  if (!product.features || !product.features.length) delete product.features;
  if (!product.usage || !product.usage.length) delete product.usage;

  $("saveProduct").disabled = true;
  try {
    if (newImage) {
      say("بنرفع الصورة…");
      const files = await uploadImage(product.id, newImage);
      product.img = files.img;
      product.thumb = files.thumb;
    }
    if (editingIndex < 0 && !product.img) {
      // he can put a product up from his phone and add the photo later: the HAVIX mark stands in,
      // and the row keeps saying the photo is still missing until he picks one
      product.img = "emblem.webp";
      product.thumb = "emblem.webp";
      product.needsPhoto = true;
    }
    if (newImage) delete product.needsPhoto;
    say("بنحفظ…");
    await commit((next) => {
      if (newCat && !next.categories.includes(newCat)) next.categories.push(newCat);
      const at = next.products.findIndex((p) => p.id === product.id);
      if (at >= 0) next.products[at] = product;
      else next.products.push(product);
      next.lastId = Math.max(next.lastId || 0, product.id);
    }, "admin: update product " + product.id);
    say("اتحفظ. الموقع بيتحدث في خلال دقيقتين.");
    closeEditor();
  } catch (error) {
    say("الحفظ فشل: " + error.message, true);
  } finally {
    $("saveProduct").disabled = false;
  }
});

let deleteArmedAt = 0;
function resetDeleteButton() {
  const button = $("deleteProduct");
  deleteArmedAt = 0;
  clearTimeout(button.armedTimer);
  button.textContent = "حذف المنتج";
  button.classList.remove("armed");
}
$("deleteProduct").addEventListener("click", async () => {
  if (editingIndex < 0 || !editing) return;
  const button = $("deleteProduct");
  const now = Date.now();
  if (!deleteArmedAt || now - deleteArmedAt > 15000) {
    deleteArmedAt = now;
    button.textContent = "متأكد؟ دوس تاني";
    button.classList.add("armed");
    clearTimeout(button.armedTimer);
    button.armedTimer = setTimeout(() => {
      resetDeleteButton();
      say("انتهت المهلة، دوس حذف تاني");
    }, 15000);
    return;
  }
  resetDeleteButton();
  button.disabled = true;
  const id = editing.id;
  try {
    await commit((next) => {
      next.lastId = Math.max(next.lastId || 0, ...next.products.map((p) => p.id));
      Object.assign(next, removeProduct(next, id));
    }, "admin: delete product " + id);
    say("اتحذف: " + editing.name);
    closeEditor();
  } catch (error) {
    say("الحذف فشل: " + error.message, true);
  } finally {
    button.disabled = false;
  }
});

// ---- discounts ----------------------------------------------------------
let picked = new Set();

const SCOPE_LABEL = { product: "منتج واحد", products: "مجموعة منتجات", category: "قسم كامل", all: "كل الموقع" };

function lineLabel(c) {
  const value = c.type === "fixed" ? money(c.value) + " ج.م" : String(Number(c.value)) + "٪";
  const where =
    c.scope === "category" ? c.category
      : c.scope === "product" ? "منتج واحد"
        : c.scope === "products" ? (c.ids || []).length + " منتجات"
          : "كل الموقع";
  // the end date he picked, in words: running until it, scheduled for it, or already finished
  const when = scheduleLabel(c);
  return value + " · " + where + (when ? " · " + when : "");
}

function renderCampaignState() {
  const el = $("campaignState");
  const list = $("campaignList");
  if (!el || !list) return;
  const offers = offersOf(data || {});
  const standalone = (data && data.campaigns ? data.campaigns : []).filter((c) => c && c.active);
  const lines = linesOf(data || {});
  // a discount whose end date has passed is not running now, so it is not counted as one
  const live = lines.filter((c) => campaignLive(c));
  el.textContent = live.length
    ? `${live.length} خصم شغال دلوقتي` + (offers.filter((o) => o.active).length ? `، جوه ${offers.filter((o) => o.active).length} عرض` : "") + "."
    : "مفيش خصم شغال دلوقتي.";
  $("openCampaign").classList.toggle("pill-on", live.length > 0);
  list.replaceChildren();

  const row = (title, meta, onToggle, onStop) => {
    const li = document.createElement("li");
    li.className = "item";
    const box = document.createElement("div");
    const name = document.createElement("div");
    name.className = "name";
    name.textContent = title;
    const m = document.createElement("div");
    m.className = "meta";
    m.textContent = meta;
    box.append(name, m);
    if (onToggle) {
      const t = document.createElement("button");
      t.type = "button";
      t.className = "btn btn-ghost";
      t.textContent = onToggle.on ? "إيقاف مؤقت" : "تشغيل";
      t.addEventListener("click", onToggle.fn);
      li.append(box, t);
    } else li.append(box);
    if (onStop) {
      const stop = document.createElement("button");
      stop.type = "button";
      stop.className = "btn btn-ghost";
      stop.textContent = "إيقاف";
      stop.addEventListener("click", onStop);
      li.append(stop);
    }
    list.append(li);
  };

  for (const o of offers) {
    row("عرض: " + o.name, (o.rules || []).length + " بنود · " + (o.active ? "شغال" : "متوقف"), {
      on: o.active,
      fn: () => toggleOffer(o.id),
    });
    for (const r of o.rules || []) {
      const li = document.createElement("li");
      li.className = "item";
      const box = document.createElement("div");
      const name = document.createElement("div");
      name.className = "name";
      name.textContent = "— " + (r.title || "بند");
      const m = document.createElement("div");
      m.className = "meta";
      m.textContent = lineLabel(r) + (r.active ? "" : " · مقفول");
      box.append(name, m);
      const t = document.createElement("button");
      t.type = "button";
      t.className = "btn btn-ghost";
      t.textContent = r.active ? "إيقاف مؤقت" : "تشغيل";
      t.addEventListener("click", () => toggleRule(o.id, r.id));
      const stop = document.createElement("button");
      stop.type = "button";
      stop.className = "btn btn-ghost";
      stop.textContent = "شيل";
      stop.addEventListener("click", () => stopCampaign(r.id));
      const acts = document.createElement("div");
      acts.className = "acts";
      acts.append(t, stop);
      li.append(box, acts);
      list.append(li);
    }
  }
  for (const c of standalone) row(c.title, lineLabel(c), null, () => stopCampaign(c.id));
}

async function toggleOffer(id) {
  try {
    await commit((next) => {
      next.offers = (next.offers || []).map((o) => (o.id === id ? { ...o, active: !o.active } : o));
      next.products = resolveProducts(next.products, linesOf(next));
    }, "admin: switch an offer");
    say("العرض اتغير، والأسعار اتحسبت من جديد.");
  } catch (error) {
    say("فشل: " + error.message, true);
  }
}

async function toggleRule(offerId, ruleId) {
  try {
    await commit((next) => {
      next.offers = (next.offers || []).map((o) =>
        o.id === offerId ? { ...o, rules: (o.rules || []).map((r) => (r.id === ruleId ? { ...r, active: !r.active } : r)) } : o,
      );
      next.products = resolveProducts(next.products, linesOf(next));
    }, "admin: switch one line of an offer");
    say("البند اتغير، وباقي العرض زي ما هو.");
  } catch (error) {
    say("فشل: " + error.message, true);
  }
}

async function stopCampaign(id) {
  try {
    await commit((next) => {
      next.campaigns = (next.campaigns || []).filter((c) => c.id !== id);
      next.offers = (next.offers || []).map((o) => ({ ...o, rules: (o.rules || []).filter((r) => r.id !== id) })).filter((o) => (o.rules || []).length);
      next.products = resolveProducts(next.products, linesOf(next));
    }, "admin: stop one line");
    say("الخصم اتوقف، والباقي زي ما هو.");
  } catch (error) {
    say("فشل: " + error.message, true);
  }
}

function readSchedule() {
  if (!$("cSchedOn").checked) return { on: false };
  return { on: true, from: $("cFrom").value, to: $("cTo").value };
}

// the shortcuts only fill the date in; he can change it afterwards
function applyDurationShortcut() {
  const days = $("cDur").value;
  if (days === "manual") {
    $("cSchedOn").checked = false;
    $("cTo").value = "";
    $("cFrom").value = "";
    $("cSchedWrap").classList.add("hidden");
  } else {
    const w = durationWindow(days);
    $("cSchedOn").checked = true;
    $("cSchedWrap").classList.remove("hidden");
    $("cTo").value = w.to;
    if (!$("cFrom").value) $("cFrom").value = w.from;
  }
  renderDurationHint();
  updateCampaignPreview();
}

function renderDurationHint() {
  const el = $("cDurHint");
  if (!el) return;
  const w = readSchedule();
  if (!w.on) {
    el.textContent = "من غير تاريخ: الخصم شغال لحد ما توقفه بنفسك.";
    return;
  }
  const to = Date.parse(w.to || "");
  if (!Number.isFinite(to)) {
    el.textContent = "اختار تاريخ النهاية.";
    return;
  }
  // Latin digits like every other number in the admin, Arabic month names like he reads them
  el.textContent = "هيخلص: " + scheduleStamp(w.to) + " — وتقدر توقفه في أي وقت قبله.";
}

function readCampaignForm() {
  return {
    title: $("cTitle").value,
    type: $("cType").value,
    // the value is read as a number further down, so it has to be Latin before that
    value: toLatinDigits($("cValue").value.trim()),
    scope: $("cScope").value,
    category: $("cCat").value,
    id: picked.size ? [...picked][0] : null,
    ids: [...picked],
    schedule: readSchedule(),
    offerId: $("cOffer").value,
    offerName: $("cOfferName").value,
  };
}

// what this one campaign would do on its own, for the preview line
function previewCampaign(form) {
  // build the record the same way a real campaign is built, then tag it so the preview can
  // tell its own offers apart. Passing a fake id would break the single-product scope.
  const rec = campaignRecord({ ...form });
  rec.id = "preview";
  const list = [...(data.campaigns || []), rec];
  const before = data.products;
  const after = resolveProducts(before, list);
  let changed = 0;
  let sample = null;
  let manual = 0;
  let noPrice = 0;
  let noEffect = 0;
  for (let i = 0; i < before.length; i++) {
    const a = before[i];
    const b = after[i];
    if (b.offerBy === "campaign" && b.offerCampaign === "preview") {
      if (b.offer !== a.offer) { changed++; if (!sample) sample = b; }
      else noEffect++;                       // it reaches the product but the price stays put
    } else if (a.offer != null && b.offerBy !== "campaign") manual++;
    else if (typeof a.price !== "number" || !(a.price > 0)) noPrice++;
    else noEffect++;
  }
  return { changed, sample, manual, noPrice, noEffect };
}

// nothing is said about the form until he has touched it, so a fresh discount opens quiet
let campaignTouched = false;

function updateCampaignPreview() {
  const form = readCampaignForm();
  // the one thing that is wrong, said once, right above the button that cannot be pressed
  const problem = campaignProblem(form);
  const problemEl = $("cProblem");
  if (problemEl) {
    const show = !!problem && campaignTouched;
    problemEl.textContent = show ? problem : "";
    problemEl.classList.toggle("hidden", !show);
  }
  const errors = validateCampaign(form, data.categories, data.products);
  const out = $("cPreview");
  if (problem) {
    out.textContent = "";
    $("cApply").disabled = true;
    return;
  }
  if (errors.length) {
    out.textContent = errors[0];
    $("cApply").disabled = true;
    return;
  }
  const result = previewCampaign(form);
  const sample = result.sample;
  let text = result.changed
    ? `هيتخفض سعر ${result.changed} منتج.`
    : "الخصم ده مش بيغيّر سعر أي منتج، فمش هينزل في الموقع.";
  if (sample) text += ` مثال: ${sample.name} من ${money(sample.price)} إلى ${money(sample.offer)} ج.م.`;
  if (result.manual) text += ` ${result.manual} منتج ليه خصم مكتوب بإيدك، ومكتوبك بيكسب فمش هيتغير.`;
  if (result.noPrice) text += ` ${result.noPrice} منتج من غير سعر، مفيش حاجة يتحسب عليها.`;
  if (result.noEffect) text += ` في ${result.noEffect} منتج الخصم مش بيوصل لسعر أقل (المبلغ أكبر من سعره، أو النسبة بتقرّب لنفس السعر).`;
  out.textContent = text;
  $("cApply").disabled = result.changed === 0;
}

// Where the price on this product comes from, so nothing is invisible to him.
function renderPriceSource() {
  const el = $("fSource");
  const clear = $("fClear");
  if (!el) return;
  const p = editing || {};
  // a numeric offer with no campaign behind it is a hand discount too, which is the shape the
  // old admin wrote; saying "no discount" there and then saving it as a pin would be a lie
  const pin = p.handOffer != null || (p.offer != null && p.offerBy !== "campaign");
  if (pin) {
    el.textContent = "السعر ده من خصمك المكتوب بإيدك، وهو اللي بيظهر في الموقع ومبيتأثرش بأي عرض. سايبه أو امسحه ورجع للسعر الأصلي.";
  } else if (p.offerBy === "campaign") {
    const c = (data.campaigns || []).find((x) => x.id === p.offerCampaign);
    el.textContent =
      c && campaignLive(c)
        ? "السعر ده من العرض: «" + c.title + "» — بيتغير لوحده لو العرض اتوقف."
        : c
          ? "السعر ده كان من العرض: «" + c.title + "»، والعرض ده متوقف دلوقتي، فالسعر في الموقع رجع للأصلي."
          : "السعر ده كان من عرض اتوقف أو اتمسح، فالسعر في الموقع رجع للأصلي.";
  } else {
    el.textContent = "السعر ده هو السعر الأصلي، مفيش عليه خصم.";
  }
  clear.classList.toggle("hidden", !pin);
}

function renderPickList() {
  const query = $("cProdSearch").value.trim();
  const single = $("cScope").value === "product";
  $("cProdHint").textContent = single
    ? "اختار منتج واحد. دوس على منتج تاني وهو اللي هيتحسب."
    : "اختار أي عدد من المنتجات.";
  const list = $("cProdList");
  list.replaceChildren();
  for (const p of data.products.filter((p) => !query || p.name.includes(query))) {
    const li = document.createElement("li");
    const box = document.createElement("input");
    box.type = single ? "radio" : "checkbox";
    if (single) box.name = "cProdOne";
    box.checked = picked.has(p.id);
    box.addEventListener("change", () => {
      if (single) {
        picked.clear();
        if (box.checked) picked.add(p.id);
        renderPickList();
      } else {
        box.checked ? picked.add(p.id) : picked.delete(p.id);
      }
      updateCampaignPreview();
    });
    const label = document.createElement("span");
    label.textContent = p.name + (p.price != null ? " · " + money(p.price) + " ج.م" : "");
    li.append(box, label);
    list.append(li);
  }
}

function syncScopeFields() {
  const scope = $("cScope").value;
  $("cCatWrap").classList.toggle("hidden", scope !== "category");
  $("cProdWrap").classList.toggle("hidden", scope !== "products" && scope !== "product");
  // one product and a picked set share the picker but never share a selection
  if (scope === "product" && picked.size > 1) picked = new Set([[...picked][0]]);
  if (scope === "product" || scope === "products") renderPickList();
  updateCampaignPreview();
}

function openCampaign() {
  // starting a campaign never touches the ones already running
  picked = new Set();
  fillCategories($("cCat"));
  $("cTitle").value = "";
  $("cType").value = "percent";
  $("cValue").value = "";
  $("cScope").value = "all";
  $("cProdSearch").value = "";
  const offerSel = $("cOffer");
  offerSel.replaceChildren();
  const none = document.createElement("option");
  none.value = "";
  none.textContent = "خصم لوحده (من غير عرض)";
  offerSel.append(none);
  for (const o of offersOf(data || {})) {
    const op = document.createElement("option");
    op.value = o.id;
    op.textContent = o.name;
    offerSel.append(op);
  }
  const fresh = document.createElement("option");
  fresh.value = "__new";
  fresh.textContent = "عرض جديد…";
  offerSel.append(fresh);
  $("cOfferNameWrap").classList.add("hidden");
  $("cOfferName").value = "";
  $("cDur").value = "manual";
  campaignTouched = false;
  const problemEl = $("cProblem");
  if (problemEl) { problemEl.textContent = ""; problemEl.classList.add("hidden"); }
  $("cSchedOn").checked = false;
  $("cTo").value = "";
  $("cFrom").value = "";
  $("cSchedWrap").classList.add("hidden");
  renderDurationHint();
  hide("app");
  show("campaign");
  syncScopeFields();
  window.scrollTo({ top: 0 });
}

function closeCampaign() {
  hide("campaign");
  show("app");
}

$("openCampaign").addEventListener("click", openCampaign);
$("cBack").addEventListener("click", closeCampaign);
$("fClear").addEventListener("click", async () => {
  $("fClear").disabled = true;
  try {
    await commit((next) => {
      next.products = next.products.map((p) => {
        if (p.id !== editing.id) return p;
        const n = { ...p };
        delete n.handOffer;
        delete n.offer;
        delete n.offerBy;
        delete n.offerCampaign;
        return n;
      });
      next.products = resolveProducts(next.products, linesOf(next));
    }, "admin: clear a hand price");
    const back = data.products.find((p) => p.id === editing.id);
    editing = back;
    $("fWas").value = back.offer ?? "";
    renderPriceSource();
    say("رجع للسعر الأصلي، ولو فيه عرض شغال بيتحسب عليه.");
  } catch (error) {
    say("فشل: " + error.message, true);
  } finally {
    $("fClear").disabled = false;
  }
});

for (const id of ["cTitle", "cType", "cValue", "cCat", "cFrom", "cTo"]) $(id).addEventListener("input", () => {
  campaignTouched = true;
  renderDurationHint();
  updateCampaignPreview();
});
$("cSchedOn").addEventListener("change", () => {
  campaignTouched = true;
  $("cSchedWrap").classList.toggle("hidden", !$("cSchedOn").checked);
  if (!$("cSchedOn").checked) { $("cTo").value = ""; $("cFrom").value = ""; $("cDur").value = "manual"; }
  renderDurationHint();
  updateCampaignPreview();
});
$("cDur").addEventListener("change", applyDurationShortcut);
$("cOffer").addEventListener("change", () => {
  $("cOfferNameWrap").classList.toggle("hidden", $("cOffer").value !== "__new");
});
$("cScope").addEventListener("change", syncScopeFields);
$("cProdSearch").addEventListener("input", renderPickList);

$("cApply").addEventListener("click", async () => {
  const form = readCampaignForm();
  if (campaignProblem(form)) return;
  if (validateCampaign(form, data.categories, data.products).length) return;
  $("cApply").disabled = true;
  try {
    say("بنفعّل الخصم…");
    await commit((next) => {
      const rec = campaignRecord(form);
      if (form.offerId === "__new") {
        // a new offer holding this line as its first rule
        const offer = { id: "of" + Date.now().toString(36), name: String(form.offerName || "").trim() || rec.title, active: true, rules: [rec] };
        next.offers = [...(next.offers || []), offer];
      } else if (form.offerId) {
        next.offers = (next.offers || []).map((o) => (o.id === form.offerId ? { ...o, rules: [...(o.rules || []), rec] } : o));
      } else {
        next.campaigns = [...(next.campaigns || []), rec];
      }
      next.products = resolveProducts(next.products, linesOf(next));
    }, "admin: start discount");
    say("الخصم اشتغل. الموقع بيتحدث في خلال دقيقتين.");
    closeCampaign();
  } catch (error) {
    say("فشل: " + error.message, true);
    updateCampaignPreview();
  }
});



// ---- featured picks for the moving strip -----------------------------------
// The strip shows these products, in this order, whenever no campaign is running.
// While a campaign is on the strip shows the discounted products instead.
let feat = [];
let featDirty = false;
// same as the catalogue picker: every product is reachable, 40 at a time
const FEAT_PAGE = 40;
let featShown = FEAT_PAGE;
// Whether the owner touched the on/off switch in this visit. Only a real touch may change
// featuredOn: the switch is filled from the page's copy of the file, which can be older than what
// was last saved, and saving an ordering change used to switch the strip back on by itself.
let featOnDirty = false;

async function openFeatured() {
  feat = Array.isArray(data.featured)
    ? data.featured.filter((id) => data.products.some((p) => p.id === id))
    : [];
  featDirty = false;
  featOnDirty = false;
  featShown = FEAT_PAGE;
  $("featOn").checked = data.featuredOn !== false;
  $("featSearch").value = "";
  renderFeatured();
  hide("app");
  show("featured");
  window.scrollTo({ top: 0 });
  // Read the switch from the file as it is now, not from the copy this page loaded with.
  try {
    const file = await api(`/repos/${OWNER}/${REPO}/contents/${DATA_PATH}?ref=${BRANCH}`);
    if (featOnDirty || featDirty) return;
    const fresh = JSON.parse(b64decode(file.content));
    data.featuredOn = fresh.featuredOn !== false;
    sha = file.sha;
    $("featOn").checked = data.featuredOn;
  } catch {
    // offline or a bad key: the switch keeps what the page already had, and rule 1 still holds
  }
}

function closeFeatured() {
  hide("featured");
  show("app");
}

function featRow(product, actions) {
  const li = document.createElement("li");
  li.className = "item";
  const img = document.createElement("img");
  img.alt = "";
  img.loading = "lazy";
  img.src = product.thumb || product.img || "";
  const box = document.createElement("div");
  const name = document.createElement("div");
  name.className = "name";
  name.textContent = product.name;
  const meta = document.createElement("div");
  meta.className = "meta";
  meta.textContent =
    (product.cat || "") + (product.price != null ? " · " + money(product.price) + " ج.م" : "");
  box.append(name, meta);
  li.append(img, box, ...actions);
  return li;
}

function featButton(label, onClick, ghost) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = ghost ? "btn btn-ghost" : "btn";
  button.textContent = label;
  button.addEventListener("click", onClick);
  return button;
}

function renderFeatured() {
  $("featCount").textContent = String(feat.length);
  const chosen = $("featChosen");
  chosen.replaceChildren();
  if (!feat.length) {
    const empty = document.createElement("p");
    empty.className = "hint";
    empty.textContent = "مفيش اختيار. الشريط هيرجع للمنتجات المقترحة زي الأول.";
    chosen.append(empty);
  }
  feat.forEach((id, index) => {
    const product = data.products.find((p) => p.id === id);
    if (!product) return;
    const up = featButton("▲", () => {
      if (index === 0) return;
      [feat[index - 1], feat[index]] = [feat[index], feat[index - 1]];
      featDirty = true;
      renderFeatured();
    }, true);
    const down = featButton("▼", () => {
      if (index === feat.length - 1) return;
      [feat[index + 1], feat[index]] = [feat[index], feat[index + 1]];
      featDirty = true;
      renderFeatured();
    }, true);
    const remove = featButton("شيل", () => {
      feat = feat.filter((x) => x !== id);
      featDirty = true;
      renderFeatured();
    }, true);
    chosen.append(featRow(product, [up, down, remove]));
  });
  const list = $("featList");
  list.replaceChildren();
  const query = ($("featSearch").value || "").trim();
  const matches = data.products.filter(
    (p) =>
      !feat.includes(p.id) &&
      (!query || p.name.includes(query) || (p.cat || "").includes(query)),
  );
  const rest = matches.slice(0, featShown);
  if (!matches.length) {
    const empty = document.createElement("p");
    empty.className = "hint";
    empty.textContent = "مفيش منتج مطابق.";
    list.append(empty);
  }
  for (const product of rest) {
    list.append(
      featRow(product, [
        featButton("ضيف", () => {
          feat.push(product.id);
          featDirty = true;
          renderFeatured();
        }),
      ]),
    );
  }
  if (matches.length > rest.length) {
    const more = document.createElement("li");
    more.className = "more";
    more.append(
      featButton("شوف المزيد (" + (matches.length - rest.length) + " كمان)", () => {
        featShown += FEAT_PAGE;
        renderFeatured();
      }, true),
    );
    list.append(more);
  }
  $("featSave").disabled = !featDirty;
  $("featSave").textContent = featDirty ? "احفظ المختارات" : "محفوظ";
}

$("openFeatured").addEventListener("click", openFeatured);
$("featBack").addEventListener("click", closeFeatured);
$("featSearch").addEventListener("input", () => {
  featShown = FEAT_PAGE;
  renderFeatured();
});
$("featOn").addEventListener("change", () => {
  featDirty = true;
  featOnDirty = true;
  renderFeatured();
});
$("featClear").addEventListener("click", () => {
  feat = [];
  featDirty = true;
  renderFeatured();
});
$("featSave").addEventListener("click", async () => {
  $("featSave").disabled = true;
  try {
    const on = $("featOn").checked;
    await commit((next) => {
      next.featured = [...feat];
      // the switch is only written when the owner actually flipped it
      if (featOnDirty) next.featuredOn = on;
    }, "admin: featured picks");
    featDirty = false;
    featOnDirty = false;
    renderFeatured();
    say("المختارات اتحفظت. الموقع بيتحدث في خلال دقيقتين.");
  } catch (error) {
    say("الحفظ فشل: " + error.message, true);
    $("featSave").disabled = false;
  }
});

// ---- hero activity line -----------------------------------------------------
function openActivity() {
  const a = data.activity;
  $("aOn").checked = !!(a && a.on);
  $("aText").value = (a && a.text) || "";
  hide("app");
  show("activity");
  updateActivityPreview();
  window.scrollTo({ top: 0 });
}
function closeActivity() {
  hide("activity");
  show("app");
}
function updateActivityPreview() {
  const err = validateActivity($("aOn").checked, $("aText").value);
  const rec = activityRecord($("aOn").checked, $("aText").value);
  $("aPreview").textContent = err || (rec.on ? "هيظهر: " + rec.text : "مش هيظهر حاجة في الموقع.");
  $("aSave").disabled = !!err;
}
$("openActivity").addEventListener("click", openActivity);
$("aBack").addEventListener("click", closeActivity);
$("aOn").addEventListener("change", updateActivityPreview);
$("aText").addEventListener("input", updateActivityPreview);
$("aSave").addEventListener("click", async () => {
  if (validateActivity($("aOn").checked, $("aText").value)) return;
  $("aSave").disabled = true;
  try {
    const rec = activityRecord($("aOn").checked, $("aText").value);
    await commit((next) => {
      next.activity = rec;
    }, "admin: activity line");
    say(rec.on ? "السطر اتحفظ. الموقع بيتحدث في خلال دقيقتين." : "السطر مقفول. مش هيظهر حاجة.");
    closeActivity();
  } catch (error) {
    say("فشل: " + error.message, true);
  } finally {
    updateActivityPreview();
  }
});

// ---- sign in ------------------------------------------------------------
async function enter(user) {
  await load();
  hide("signIn");
  show("app");
  show("signOut");
  if (user) say("أهلاً " + (user.name || user.login));
}

$("signInBtn").addEventListener("click", async () => {
  token = $("token").value.trim();
  if (!token) return say("الصق المفتاح الأول", true);
  $("signInBtn").disabled = true;
  try {
    const user = await api("/user");
    storeToken(token, $("remember").checked);
    $("token").value = "";
    await enter(user);
  } catch (error) {
    say(error.expired ? error.message : "المفتاح مش شغال: " + error.message, true);
    token = "";
  } finally {
    $("signInBtn").disabled = false;
  }
});

$("signOut").addEventListener("click", () => {
  clearToken();
  location.reload();
});

$("search").addEventListener("input", render);
$("newProduct").addEventListener("click", () => openEditor(-1));
$("cancelEdit").addEventListener("click", closeEditor);
$("fImage").addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file) return;
  $("preview").src = URL.createObjectURL(file);
  $("preview").style.display = "block";
  $("fImageName").textContent = file.name;
  newImage = file;
});

// ---- boot ---------------------------------------------------------------
token = loadToken();
if (token) {
  api("/user")
    .then((user) => enter(user))
    .catch(() => {
      clearToken();
      token = "";
    });
}


// ---- the featured grid on the catalogue page ---------------------------------
// A different thing from the strip above: this is the section inside /catalog. He picks the
// products himself, in his order, from the whole catalogue and in any number. An empty pick
// means the section does not render at all.
let cf = [];
let cfDirty = false;
// the «باقي المنتجات» list: every product is reachable, shown 40 at a time so the pictures do
// not all load at once
const CF_PAGE = 40;
let cfShown = CF_PAGE;
const normSearch = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

function openCatFeat() {
  cf = Array.isArray(data.catalogFeatured)
    ? data.catalogFeatured.filter((id) => data.products.some((p) => p.id === id))
    : [];
  cfDirty = false;
  cfShown = CF_PAGE;
  $("cfSearch").value = "";
  renderCatFeat();
  hide("app");
  show("catFeat");
  window.scrollTo({ top: 0 });
}

function closeCatFeat() {
  hide("catFeat");
  show("app");
}

function renderCatFeat() {
  $("cfCount").textContent = String(cf.length);
  const chosen = $("cfChosen");
  chosen.replaceChildren();
  if (!cf.length) {
    const empty = document.createElement("p");
    empty.className = "hint";
    empty.textContent = "مفيش اختيار. القسم مش هيظهر في صفحة الكتالوج لحد ما تختار.";
    chosen.append(empty);
  }
  cf.forEach((id, index) => {
    const product = data.products.find((p) => p.id === id);
    if (!product) return;
    const up = featButton("▲", () => {
      if (index === 0) return;
      [cf[index - 1], cf[index]] = [cf[index], cf[index - 1]];
      cfDirty = true;
      renderCatFeat();
    }, true);
    const down = featButton("▼", () => {
      if (index === cf.length - 1) return;
      [cf[index + 1], cf[index]] = [cf[index], cf[index + 1]];
      cfDirty = true;
      renderCatFeat();
    }, true);
    const remove = featButton("شيل", () => {
      cf = cf.filter((x) => x !== id);
      cfDirty = true;
      renderCatFeat();
    }, true);
    chosen.append(featRow(product, [up, down, remove]));
  });
  const list = $("cfList");
  list.replaceChildren();
  const query = normSearch($("cfSearch").value);
  const matches = data.products.filter(
    (p) =>
      !cf.includes(p.id) &&
      (!query ||
        normSearch(p.name).includes(query) ||
        normSearch(p.cat).includes(query)),
  );
  const rest = matches.slice(0, cfShown);
  if (!matches.length) {
    const empty = document.createElement("p");
    empty.className = "hint";
    empty.textContent = "مفيش منتج مطابق.";
    list.append(empty);
  }
  for (const product of rest) {
    list.append(
      featRow(product, [
        featButton("ضيف", () => {
          cf.push(product.id);
          cfDirty = true;
          renderCatFeat();
        }),
      ]),
    );
  }
  if (matches.length > rest.length) {
    const more = document.createElement("li");
    more.className = "more";
    more.append(
      featButton("شوف المزيد (" + (matches.length - rest.length) + " كمان)", () => {
        cfShown += CF_PAGE;
        renderCatFeat();
      }, true),
    );
    list.append(more);
  }
  $("cfSave").disabled = !cfDirty;
  $("cfSave").textContent = cfDirty ? "احفظ المختارات" : "محفوظ";
}

$("openCatFeat").addEventListener("click", openCatFeat);
$("cfBack").addEventListener("click", closeCatFeat);
$("cfSearch").addEventListener("input", () => {
  cfShown = CF_PAGE;
  renderCatFeat();
});
$("cfClear").addEventListener("click", () => {
  cf = [];
  cfDirty = true;
  renderCatFeat();
});
$("cfSave").addEventListener("click", async () => {
  $("cfSave").disabled = true;
  try {
    await commit((next) => {
      next.catalogFeatured = [...cf];
    }, "admin: catalogue featured picks");
    cfDirty = false;
    renderCatFeat();
    say("مختارات الكتالوج اتحفظت. الموقع بيتحدث في خلال دقيقتين.");
  } catch (error) {
    say("الحفظ فشل: " + error.message, true);
    $("cfSave").disabled = false;
  }
});


// ---- the back arrow at the top of the screen -------------------------------------------------
// It does exactly what the button at the bottom of the current screen does, so where "back" goes is
// still decided in one place and the arrow only mirrors it. The bottom buttons stay where they are.
const BACK_TARGETS = [
  ["editor", "cancelEdit"],
  ["campaign", "cBack"],
  ["featured", "featBack"],
  ["catFeat", "cfBack"],
  ["activity", "aBack"],
];

function syncBackTop() {
  const arrow = $("backTop");
  if (!arrow) return;
  const hit = BACK_TARGETS.find(([panel, btn]) => {
    const p = $(panel), b = $(btn);
    return p && b && !p.classList.contains("hidden");
  });
  arrow.dataset.target = hit ? hit[1] : "";
  arrow.classList.toggle("hidden", !hit);
  // the word under the logo: «رجوع» while a panel is open, the dashboard name otherwise
  const label = $("hdrSub");
  if (label) {
    label.textContent = hit ? "رجوع" : "لوحة تحكم المنتجات";
    label.classList.toggle("is-back", Boolean(hit));
  }
}

const backArrow = $("backTop");
if (backArrow) {
  backArrow.addEventListener("click", () => {
    const target = $(backArrow.dataset.target || "");
    if (target && !target.classList.contains("hidden")) target.click();
  });
  ["app", "editor", "campaign", "featured", "catFeat", "activity"].forEach((id) => {
    const panel = $(id);
    if (panel) new MutationObserver(syncBackTop).observe(panel, { attributes: true, attributeFilter: ["class"] });
  });
  syncBackTop();

  const label = $("hdrSub");
  if (label) {
    label.addEventListener("click", () => {
      if (!label.classList.contains("is-back")) return;
      const target = $(backArrow.dataset.target || "");
      if (target && !target.classList.contains("hidden")) target.click();
    });
  }
}

// ---- the header gets out of the way on the way down, and is back on the way up ----------------
// It only moves with a transform, so the page below it does not shift when it leaves or returns.
(() => {
  const header = document.querySelector("header");
  if (!header) return;
  let last = window.scrollY;
  let queued = false;
  const apply = () => {
    queued = false;
    const y = window.scrollY;
    if (y <= 24) header.classList.remove("hdr-hidden");
    else if (y > last + 6) header.classList.add("hdr-hidden");
    else if (y < last - 6) header.classList.remove("hdr-hidden");
    last = y;
  };
  window.addEventListener(
    "scroll",
    () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(apply);
    },
    { passive: true }
  );
})();
