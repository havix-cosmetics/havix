// HAVIX admin. Edits products.json (and uploads product images) through the GitHub Contents API.
// Every write goes through commit(): it works on a copy, sends it with the file's current sha,
// and only replaces the local data when GitHub accepted it. A sha conflict (the file changed
// somewhere else) reloads the newest file and asks you to repeat the change, so nothing is
// silently overwritten and the screen never shows data that was not saved.
import { activityRecord, campaignLive, campaignsOf, campaignRecord, durationWindow, resolveProducts, scheduleOn, validateActivity, validateCampaign } from "./pricing.js";

const OWNER = "havix-cosmetics";
const REPO = "havix";
const BRANCH = "main";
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

function say(message, isError) {
  const el = $("status");
  el.textContent = message;
  el.className = "status on" + (isError ? " err" : "");
  clearTimeout(say.timer);
  say.timer = setTimeout(() => (el.className = "status"), isError ? 9000 : 4000);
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
    const expired = new ApiError("انتهت صلاحية المفتاح. اعمل مفتاح جديد بنفس الخطوات وادخل تاني.", 401);
    expired.expired = true;
    throw expired;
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
async function load() {
  const file = await api(`/repos/${OWNER}/${REPO}/contents/${DATA_PATH}?ref=${BRANCH}`);
  sha = file.sha;
  const parsed = JSON.parse(b64decode(file.content));
  parsed.products = Array.isArray(parsed.products) ? parsed.products : [];
  parsed.categories = Array.isArray(parsed.categories) ? parsed.categories : [];
  // several campaigns can run at once; an older file carried one, so fold it into the list
  parsed.campaigns = campaignsOf(parsed);
  delete parsed.campaign;
  data = parsed;
  render();
}

async function commit(mutate, message) {
  const next = structuredClone(data);
  mutate(next);
  next.updated = new Date().toISOString().slice(0, 10);
  try {
    const result = await api(`/repos/${OWNER}/${REPO}/contents/${DATA_PATH}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, content: b64encode(JSON.stringify(next, null, 1) + "\n"), sha, branch: BRANCH }),
    });
    sha = result.content.sha;
    data = next;
    render();
  } catch (error) {
    if (error.status === 409 || error.status === 422) {
      await load();
      throw new Error("الملف اتعدل من مكان تاني. حمّلت أحدث نسخة، راجع التعديل وجرّب تاني.");
    }
    throw error;
  }
}

async function uploadImage(id, file) {
  const bitmap = await createImageBitmap(file);
  const max = 1000;
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const base64 = canvas.toDataURL("image/webp", 0.82).split(",")[1];
  const path = `products/custom/p${id}-${Date.now()}.webp`;
  await api(`/repos/${OWNER}/${REPO}/contents/${path}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: "admin: product image " + id, content: base64, branch: BRANCH }),
  });
  return path;
}

// ---- product list -------------------------------------------------------
const money = (n) => Number(n).toLocaleString("en-US");

function render() {
  const query = ($("search").value || "").trim();
  const list = $("list");
  list.replaceChildren();
  const shown = data.products.filter((p) => !query || p.name.includes(query) || (p.cat || "").includes(query));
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
      (product.offer != null ? " · بعد الخصم " + money(product.offer) : "");
    box.append(name, meta);
    const button = document.createElement("button");
    button.className = "btn btn-ghost";
    button.type = "button";
    button.textContent = "تعديل";
    button.addEventListener("click", () => openEditor(data.products.indexOf(product)));
    li.append(img, box, button);
    list.append(li);
  }
  renderCampaignState();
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
  $("fWas").value = (editing.handOffer != null ? editing.handOffer : editing.offer) ?? "";
  renderPriceSource();
  $("fSize").value = editing.size || "";
  $("fNote").value = editing.note || "";
  $("fImage").value = "";
  $("fImageName").textContent = "مفيش صورة مختارة";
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

function readNumber(id, label) {
  const raw = $(id).value.trim();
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
    note: $("fNote").value.trim() || null,
  };
  // what he types in «السعر بعد الخصم» is the product's own offer; a campaign may beat it,
  // and the bigger discount is what the customer pays. Nothing is ever stacked.
  product.handOffer = offer.value;
  delete product.offerBy;
  delete product.offerCampaign;
  product = resolveProducts([product], data && data.campaigns)[0];

  $("saveProduct").disabled = true;
  try {
    if (newImage) {
      say("بنرفع الصورة…");
      const path = await uploadImage(product.id, newImage);
      product.img = path;
      product.thumb = path;
    }
    if (editingIndex < 0 && !product.img) throw new Error("اختار صورة للمنتج الجديد");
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
      next.products = next.products.filter((p) => p.id !== id);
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

function renderCampaignState() {
  const el = $("campaignState");
  if (!el) return;
  const running = (data && data.campaigns ? data.campaigns : []).filter((c) => c && c.active);
  const discounted = data ? data.products.filter((p) => p.offerBy === "campaign").length : 0;
  el.textContent = running.length
    ? `${running.length} خصم شغال دلوقتي، بيخفضوا ${discounted} منتج.`
    : "مفيش خصم شغال دلوقتي.";
  $("openCampaign").classList.toggle("pill-on", running.length > 0);
  const list = $("campaignList");
  if (!list) return;
  list.replaceChildren();
  for (const c of running) {
    const li = document.createElement("li");
    li.className = "item";
    const box = document.createElement("div");
    const name = document.createElement("div");
    name.className = "name";
    name.textContent = c.title;
    const meta = document.createElement("div");
    meta.className = "meta";
    const value = c.type === "fixed" ? money(c.value) + " ج.م" : String(Number(c.value)) + "٪";
    const where = c.scope === "category" ? c.category : c.scope === "product" ? "منتج واحد" : c.scope === "products" ? (c.ids || []).length + " منتجات" : "كل الموقع";
    const when = scheduleOn(c)
      ? (campaignLive(c) ? " · شغال دلوقتي" : " · مجدول")
      : "";
    meta.textContent = value + " · " + where + when;
    box.append(name, meta);
    const stop = document.createElement("button");
    stop.type = "button";
    stop.className = "btn btn-ghost";
    stop.textContent = "إيقاف";
    stop.addEventListener("click", () => stopCampaign(c.id));
    li.append(box, stop);
    list.append(li);
  }
}

async function stopCampaign(id) {
  try {
    await commit((next) => {
      next.campaigns = (next.campaigns || []).filter((c) => c.id !== id);
      next.products = resolveProducts(next.products, next.campaigns);
    }, "admin: stop one discount");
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
  const when = new Date(to).toLocaleString("ar-EG", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });
  el.textContent = "هيخلص: " + when + " — وتقدر توقفه في أي وقت قبله.";
}

function readCampaignForm() {
  return {
    title: $("cTitle").value,
    type: $("cType").value,
    value: $("cValue").value,
    scope: $("cScope").value,
    category: $("cCat").value,
    id: picked.size ? [...picked][0] : null,
    ids: [...picked],
    schedule: readSchedule(),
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
  for (let i = 0; i < before.length; i++) {
    const a = before[i];
    const b = after[i];
    if (b.offerBy === "campaign" && b.offerCampaign === "preview") {
      if (b.offer !== a.offer) { changed++; if (!sample) sample = b; }
    } else if (a.offer != null && b.offerBy !== "campaign") manual++;
  }
  return { changed, sample, skipped: Array.from({ length: manual }, () => ({ reason: "manual-offer" })) };
}

function updateCampaignPreview() {
  const form = readCampaignForm();
  const errors = validateCampaign(form, data.categories, data.products);
  const out = $("cPreview");
  if (errors.length) {
    out.textContent = errors[0];
    $("cApply").disabled = true;
    return;
  }
  const result = previewCampaign(form);
  const sample = result.sample;
  const manual = result.skipped.filter((s) => s.reason === "manual-offer").length;
  const none = result.skipped.filter((s) => s.reason === "no-effect").length;
  let text = `هيتخفض سعر ${result.changed} منتج.`;
  if (sample) text += ` مثال: ${sample.name} من ${money(sample.price)} إلى ${money(sample.offer)} ج.م.`;
  if (manual) text += ` ${manual} منتج ليه خصم مكتوب بإيدك، مش هيتغير.`;
  if (none) text += ` ${none} منتج مفيش خصم يتطبق عليه (من غير سعر أو الخصم مش بيغير السعر).`;
  out.textContent = text;
  $("cApply").disabled = result.changed === 0;
}

// Where the price on this product comes from, so nothing is invisible to him.
function renderPriceSource() {
  const el = $("fSource");
  const clear = $("fClear");
  if (!el) return;
  const p = editing || {};
  const pin = p.handOffer != null;
  if (pin) {
    el.textContent = "السعر ده من خصمك المكتوب بإيدك، وهو اللي بيظهر في الموقع ومبيتأثرش بأي عرض. سايبه أو امسحه ورجع للسعر الأصلي.";
  } else if (p.offerBy === "campaign") {
    const c = (data.campaigns || []).find((x) => x.id === p.offerCampaign);
    el.textContent = "السعر ده من العرض: «" + (c ? c.title : "عرض شغال") + "» — بيتغير لوحده لو العرض اتوقف.";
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
  $("cDur").value = "manual";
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
      next.products = resolveProducts(next.products, next.campaigns);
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
  renderDurationHint();
  updateCampaignPreview();
});
$("cSchedOn").addEventListener("change", () => {
  $("cSchedWrap").classList.toggle("hidden", !$("cSchedOn").checked);
  if (!$("cSchedOn").checked) { $("cTo").value = ""; $("cFrom").value = ""; $("cDur").value = "manual"; }
  renderDurationHint();
  updateCampaignPreview();
});
$("cDur").addEventListener("change", applyDurationShortcut);
$("cScope").addEventListener("change", syncScopeFields);
$("cProdSearch").addEventListener("input", renderPickList);

$("cApply").addEventListener("click", async () => {
  const form = readCampaignForm();
  if (validateCampaign(form, data.categories, data.products).length) return;
  $("cApply").disabled = true;
  try {
    say("بنفعّل الخصم…");
    await commit((next) => {
      next.campaigns = [...(next.campaigns || []), campaignRecord(form)];
      next.products = resolveProducts(next.products, next.campaigns);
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

function openFeatured() {
  feat = Array.isArray(data.featured)
    ? data.featured.filter((id) => data.products.some((p) => p.id === id))
    : [];
  featDirty = false;
  $("featSearch").value = "";
  renderFeatured();
  hide("app");
  show("featured");
  window.scrollTo({ top: 0 });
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
  const rest = data.products
    .filter(
      (p) =>
        !feat.includes(p.id) &&
        (!query || p.name.includes(query) || (p.cat || "").includes(query)),
    )
    .slice(0, 60);
  if (!rest.length) {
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
  $("featSave").disabled = !featDirty;
  $("featSave").textContent = featDirty ? "احفظ المختارات" : "محفوظ";
}

$("openFeatured").addEventListener("click", openFeatured);
$("featBack").addEventListener("click", closeFeatured);
$("featSearch").addEventListener("input", renderFeatured);
$("featClear").addEventListener("click", () => {
  feat = [];
  featDirty = true;
  renderFeatured();
});
$("featSave").addEventListener("click", async () => {
  $("featSave").disabled = true;
  try {
    await commit((next) => {
      next.featured = [...feat];
    }, "admin: featured picks");
    featDirty = false;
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

