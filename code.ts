/**
 * Zalik & Ridhmi — Wedding RSVP & Wishes  →  Google Sheets
 * ----------------------------------------------------------
 * Paste this whole file into Google Apps Script (Extensions ▸ Apps Script ▸ Code.gs)
 * and deploy it as a Web App (Execute as: Me · Who has access: Anyone).
 *
 * • Automatically creates two separate sheets ("RSVP" and "Wishes") with styled headers.
 * • POST  ?sheet=RSVP | Wishes           → appends a row
 * • GET   ?action=wishes                 → returns all wishes as JSON (newest first)
 * • GET   (no params)                    → health check
 * • Run setup() once from the editor to create the sheets immediately (optional).
 */

var SPREADSHEET_ID = '1NhCNLztRNjAKHi26MLN39NJ1RvOv9yyecy56qsBqq6k';

var SHEETS = {
  RSVP: {
    name: 'RSVP',
    headers: ['Timestamp', 'Full Name', 'Phone', 'Attendance', 'Guests', 'Notes', 'Invited As'],
    widths: [170, 220, 140, 130, 80, 320, 220],
  },
  WISHES: {
    name: 'Wishes',
    headers: ['Timestamp', 'Name', 'Message'],
    widths: [170, 220, 520],
  },
};

var HEADER_BG = '#C9A961'; // soft gold
var HEADER_FG = '#FFFFFF';

// ─── Web App entry points ────────────────────────────────────

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);

    var p = parsePayload_(e);
    var key = normaliseSheetKey_(p.sheet);
    if (!key) {
      return json_({ ok: false, error: 'Invalid sheet. Use "RSVP" or "Wishes".' });
    }

    var sheet = getOrCreateSheet_(key);
    var row;

    if (key === 'RSVP') {
      row = [
        new Date(),
        clean_(p.name),
        p.phone ? "'" + String(p.phone).trim().slice(0, 40) : '', // stored as text: keeps leading 0 / +94
        clean_(p.attendance) || 'Attending',
        clean_(p.guests),
        clean_(p.notes || p.dietary),
        clean_(p.invitedAs),
      ];
    } else {
      row = [new Date(), clean_(p.name), clean_(p.message)];
    }

    if (!row[1]) {
      return json_({ ok: false, error: 'Name is required.' });
    }

    sheet.appendRow(row);
    return json_({ ok: true, sheet: sheet.getName(), row: sheet.getLastRow() });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    try { lock.releaseLock(); } catch (_ignored) {}
  }
}

function doGet(e) {
  var action = e && e.parameter ? String(e.parameter.action || '') : '';

  if (action === 'wishes') {
    try {
      var sheet = getOrCreateSheet_('WISHES');
      var last = sheet.getLastRow();
      var wishes = [];
      if (last > 1) {
        var values = sheet.getRange(2, 1, last - 1, 3).getValues();
        for (var i = values.length - 1; i >= 0; i--) {
          var r = values[i];
          if (!r[1] || !r[2]) continue;
          wishes.push({
            timestamp: r[0] instanceof Date ? r[0].toISOString() : String(r[0]),
            name: String(r[1]),
            message: String(r[2]),
          });
        }
      }
      return json_({ ok: true, wishes: wishes });
    } catch (err) {
      return json_({ ok: false, error: String(err), wishes: [] });
    }
  }

  return json_({ ok: true, message: 'Zalik & Ridhmi wedding endpoint is running.' });
}

/** Optional: run once from the Apps Script editor to create both sheets now. */
function setup() {
  getOrCreateSheet_('RSVP');
  getOrCreateSheet_('WISHES');
}

// ─── Helpers ─────────────────────────────────────────────────

function normaliseSheetKey_(value) {
  var v = String(value || '').trim().toUpperCase();
  if (v === 'RSVP') return 'RSVP';
  if (v === 'WISHES' || v === 'WISH') return 'WISHES';
  return null;
}

function getOrCreateSheet_(key) {
  var cfg = SHEETS[key];
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  var sheet = ss.getSheetByName(cfg.name);

  if (!sheet) {
    sheet = ss.insertSheet(cfg.name);
  }

  // Write & style headers if the first row is empty (new or blank sheet)
  var firstCell = sheet.getRange(1, 1).getValue();
  if (firstCell === '' || firstCell === null) {
    var header = sheet.getRange(1, 1, 1, cfg.headers.length);
    header
      .setValues([cfg.headers])
      .setFontWeight('bold')
      .setFontColor(HEADER_FG)
      .setBackground(HEADER_BG)
      .setHorizontalAlignment('center')
      .setVerticalAlignment('middle');
    sheet.setFrozenRows(1);
    sheet.setRowHeight(1, 32);
    for (var i = 0; i < cfg.widths.length; i++) {
      sheet.setColumnWidth(i + 1, cfg.widths[i]);
    }
    sheet.getRange('A:A').setNumberFormat('yyyy-mm-dd hh:mm:ss');
    // Wrap long text columns (Notes / Message)
    sheet.getRange(1, cfg.headers.length === 3 ? 3 : 6, sheet.getMaxRows(), 1).setWrap(true);
  }

  return sheet;
}

function parsePayload_(e) {
  var params = (e && e.parameter) || {};
  if (Object.keys(params).length > 0) return params;

  var body = e && e.postData && e.postData.contents ? e.postData.contents : '';
  if (!body) return {};

  try {
    return JSON.parse(body);
  } catch (_notJson) {
    var out = {};
    body.split('&').forEach(function (pair) {
      if (!pair) return;
      var idx = pair.indexOf('=');
      var k = decodeURIComponent((idx >= 0 ? pair.slice(0, idx) : pair).replace(/\+/g, ' '));
      var v = idx >= 0 ? decodeURIComponent(pair.slice(idx + 1).replace(/\+/g, ' ')) : '';
      out[k] = v;
    });
    return out;
  }
}

/** Trim, cap length, and neutralise spreadsheet formula injection. */
function clean_(value) {
  var s = String(value == null ? '' : value).trim().slice(0, 2000);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
