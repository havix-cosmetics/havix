const SECRET = 'PASTE_SECRET_HERE';
const SHEET_ID = '1HABMddC6maWrR5lEk0H1EhP0E1CxyKgEy-dx1TD5fmk';
const SHEET = 'الطلبات';
const HEAD = ['التاريخ والساعة', 'رقم الطلب', 'الاسم', 'الرقم', 'المحافظة', 'العنوان', 'المنتجات', 'الكمية', 'الإجمالي', 'ملاحظات'];
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function sh_() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var t = ss.getSheetByName(SHEET) || ss.insertSheet(SHEET);
  if (t.getLastRow() === 0) { t.appendRow(HEAD); t.setFrozenRows(1); }
  t.getRange('D:D').setNumberFormat('@');
  return t;
}
function doGet() { return out_({ ok: true, ready: true }); }
function doPost(e) {
  try {
    var b = JSON.parse(e.postData.contents);
    if (!b || b.secret !== SECRET) return out_({ ok: false, error: 'forbidden' });
    if (!b.name || !b.phone || !Array.isArray(b.lines) || !b.lines.length) return out_({ ok: false, error: 'incomplete' });
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      var t = sh_();
      var last = t.getLastRow();
      var prev = last > 1 ? Number(t.getRange(last, 2).getValue()) : 1000;
      var no = (isNaN(prev) ? 1000 : prev) + 1;
      var items = b.lines.map(function (x) { return x.name + (x.size ? ' (' + x.size + ')' : ''); }).join(' | ');
      var qty = b.lines.reduce(function (n, x) { return n + Number(x.qty || 0); }, 0);
      t.appendRow([new Date(), no, b.name, b.phone, b.governorate || '', b.address || '', items, qty, b.total != null ? b.total : '', b.notes || '']);
      t.getRange(t.getLastRow(), 4).setNumberFormat('@').setValue(String(b.phone));
      return out_({ ok: true, orderNo: no });
    } finally { lock.releaseLock(); }
  } catch (err) { return out_({ ok: false, error: String(err) }); }
}
