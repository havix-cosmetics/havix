const SECRET = 'PASTE_SECRET_HERE';
const SHEET_ID = '1HABMddC6maWrR5lEk0H1EhP0E1CxyKgEy-dx1TD5fmk';
const SHEET = 'الطلبات';
const HEAD = ['التاريخ والساعة', 'رقم الطلب', 'الاسم', 'الرقم', 'المحافظة', 'العنوان', 'المنتجات', 'الكمية', 'الإجمالي', 'ملاحظات', 'الكود'];
// The page sends a reference with every order and repeats it on every retry, so a retry, a double
// tap or a second visit must never become a second row. A reference this script has already written
// is answered with the number it already gave. The map lives in the script's own properties, which
// keeps the sheet exactly as it is: the same ten columns, one row per order.
const REFS_KEY = 'orderRefs';
const REFS_MAX = 120;
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function refs_() {
  try {
    var raw = PropertiesService.getScriptProperties().getProperty(REFS_KEY);
    var o = raw ? JSON.parse(raw) : {};
    return o && typeof o === 'object' ? o : {};
  } catch (e) { return {}; }
}
function remember_(ref, no) {
  if (!ref) return;
  try {
    var o = refs_();
    o[ref] = no;
    var keys = Object.keys(o);
    while (keys.length > REFS_MAX) { delete o[keys.shift()]; }
    PropertiesService.getScriptProperties().setProperty(REFS_KEY, JSON.stringify(o));
  } catch (e) { /* the row is written; losing the reference only risks a duplicate on a retry */ }
}
function sh_() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var t = ss.getSheetByName(SHEET) || ss.insertSheet(SHEET);
  if (t.getLastRow() === 0) { t.appendRow(HEAD); t.setFrozenRows(1); }
  else if (!t.getRange(1, 11).getValue()) {
    // the sheet already existed with its ten columns: the code gets the column after them, and its
    // header is copied from the one beside it so the header row still reads as one header
    t.getRange('J1').copyTo(t.getRange('K1'));
    t.getRange(1, 11).setValue('الكود');
  }
  t.getRange('D:D').setNumberFormat('@');
  return t;
}
// the checkout page calls this to pay for the cold start before the customer taps; it writes nothing.
// v is the reference-aware version: the page only retries a write against a script that answers 2 or more
function doGet() { return out_({ ok: true, ready: true, v: 2 }); }
function doPost(e) {
  try {
    var b = JSON.parse(e.postData.contents);
    if (!b || b.secret !== SECRET) return out_({ ok: false, error: 'forbidden' });
    if (!b.name || !b.phone || !Array.isArray(b.lines) || !b.lines.length) return out_({ ok: false, error: 'incomplete' });
    var ref = typeof b.ref === 'string' ? b.ref.slice(0, 64) : '';
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      if (ref) {
        var seen = refs_();
        if (seen[ref]) return out_({ ok: true, orderNo: seen[ref], duplicate: true });
      }
      var t = sh_();
      var last = t.getLastRow();
      var prev = last > 1 ? Number(t.getRange(last, 2).getValue()) : 1000;
      var no = (isNaN(prev) ? 1000 : prev) + 1;
      var items = b.lines.map(function (x) { return x.name + (x.size ? ' (' + x.size + ')' : ''); }).join(' | ');
      var qty = b.lines.reduce(function (n, x) { return n + Number(x.qty || 0); }, 0);
      t.appendRow([new Date(), no, b.name, b.phone, b.governorate || '', b.address || '', items, qty, b.total != null ? b.total : '', b.notes || '', b.code || '']);
      t.getRange(t.getLastRow(), 4).setNumberFormat('@').setValue(String(b.phone));
      remember_(ref, no);
      return out_({ ok: true, orderNo: no });
    } finally { lock.releaseLock(); }
  } catch (err) { return out_({ ok: false, error: String(err) }); }
}
