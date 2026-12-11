/**
 * The order sheet: appends one row per order and answers with the order number it assigned.
 * Deployed as a web app (Execute as: me, Who has access: anyone). The URL is public on purpose:
 * it holds no secret, it can only append, and it refuses anything without a name, a phone and
 * at least one line.
 *
 * Sheet columns, in this order:
 * التاريخ والساعة | رقم الطلب | الاسم | الرقم | المحافظة | العنوان | المنتجات | الكمية | الإجمالي | ملاحظات
 */
var SHEET_NAME = 'HAVIX Orders';
var HEADER = ['التاريخ والساعة', 'رقم الطلب', 'الاسم', 'الرقم', 'المحافظة', 'العنوان', 'المنتجات', 'الكمية', 'الإجمالي', 'ملاحظات'];

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEADER);
    sh.getRange(1, 1, 1, HEADER.length).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function nextOrderNo_(sh) {
  var last = sh.getLastRow();
  if (last < 2) return 1001;
  var prev = Number(sh.getRange(last, 2).getValue());
  return isNaN(prev) ? 1001 : prev + 1;
}

function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents);
    if (!body || !body.name || !body.phone || !Array.isArray(body.lines) || !body.lines.length) {
      return json_({ ok: false, error: 'incomplete order' });
    }
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      var sh = sheet_();
      var no = nextOrderNo_(sh);
      var items = body.lines.map(function (l) { return l.name + (l.size ? ' (' + l.size + ')' : ''); }).join(' | ');
      var qty = body.lines.reduce(function (n, l) { return n + Number(l.qty || 0); }, 0);
      sh.appendRow([
        new Date(),
        no,
        body.name,
        body.phone,
        body.governorate || '',
        body.address || '',
        items,
        qty,
        body.total != null ? body.total : '',
        body.notes || '',
      ]);
      return json_({ ok: true, orderNo: no });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
