/**
 * GOOGLE APPS SCRIPT - PORTAL PEREKODAN SK@S SK MORIB
 * Penyimpanan Data Berpusat di Google Sheets & Muat Naik Sijil ke Google Drive
 *
 * ID Google Sheet Rasmi : 1A4JK0Y2w8Qy7R0FPUY6JRhNlivKN5D6hTzG7J0GMLP8
 * ID Folder Google Drive: 1--leBUK-c3joz0DebR-Qx380dlCk1hw4
 *
 * Cara Pasang:
 * 1. Buka Google Sheet di atas -> menu Extensions > Apps Script.
 * 2. Padam kod asal dan tampal keseluruhan skrip ini.
 * 3. Klik Deploy > New deployment > Select type: Web app.
 * 4. Execute as: "Me" | Who has access: "Anyone".
 * 5. Luluskan kebenaran Google Sheets & Google Drive apabila diminta.
 * 6. Salin Web App URL (/exec) dan tampal ke dalam Portal SK@S atau Vercel Env (VITE_GOOGLE_SHEET_SYNC_URL).
 */

var SPREADSHEET_ID = '1A4JK0Y2w8Qy7R0FPUY6JRhNlivKN5D6hTzG7J0GMLP8';
var DRIVE_FOLDER_ID = '1--leBUK-c3joz0DebR-Qx380dlCk1hw4';

var SHEET_GURU = 'Senarai_Guru';
var SHEET_KEKUATAN = 'Kekuatan_Kami';
var SHEET_PENCAPAIAN = 'Pencapaian_Kami';

var HEADERS_GURU = ['ID', 'Nama', 'No_KP', 'Tarikh_Cipta', 'Tarikh_Kemaskini'];
var HEADERS_KEKUATAN = [
  'ID',
  'Nama_Guru',
  'Jawatan',
  'Tarikh_Lantikan_Jawatan',
  'Senarai_Lantikan_JSON',
  'Ringkasan_Lantikan',
  'Tahun_Terkini',
  'Tarikh_Cipta',
  'Tarikh_Kemaskini',
  'Evidens_URL',
  'Evidens_Label',
];
var HEADERS_PENCAPAIAN = [
  'ID',
  'Timestamp',
  'Tarikh_Aktiviti',
  'Tahun',
  'Nama_Guru',
  'Peranan_Guru',
  'Jenis_Program',
  'Nama_Aktiviti',
  'Nama_Murid',
  'Peringkat',
  'Pencapaian',
  'Evidens_URL',
  'Evidens_Label',
];

function getTargetSpreadsheet() {
  if (SPREADSHEET_ID) {
    try {
      return SpreadsheetApp.openById(SPREADSHEET_ID);
    } catch (err) {
      // Fallback ke spreadsheet aktif jika dipautkan terus
    }
  }
  return SpreadsheetApp.getActiveSpreadsheet();
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function ensureSheet(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    var headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#0f172a');
    headerRange.setFontColor('#ffffff');
    sheet.setFrozenRows(1);
  } else if (sheet.getLastColumn() < headers.length) {
    var missingCount = headers.length - sheet.getLastColumn();
    var startCol = sheet.getLastColumn() + 1;
    var extraRange = sheet.getRange(1, startCol, 1, missingCount);
    extraRange.setValues([headers.slice(startCol - 1)]);
    extraRange.setFontWeight('bold');
    extraRange.setBackground('#0f172a');
    extraRange.setFontColor('#ffffff');
  }
  return sheet;
}

function getAllPayload() {
  var ss = getTargetSpreadsheet();
  var guruSheet = ensureSheet(ss, SHEET_GURU, HEADERS_GURU);
  var kekuatanSheet = ensureSheet(ss, SHEET_KEKUATAN, HEADERS_KEKUATAN);
  var pencapaianSheet = ensureSheet(ss, SHEET_PENCAPAIAN, HEADERS_PENCAPAIAN);

  var teachers = [];
  var guruRows = guruSheet.getDataRange().getValues();
  for (var i = 1; i < guruRows.length; i++) {
    var row = guruRows[i];
    if (!row[0] && !row[1]) continue;
    teachers.push({
      id: String(row[0] || ''),
      nama: String(row[1] || ''),
      noKp: row[2] ? String(row[2]) : undefined,
      createdAt: String(row[3] || new Date().toISOString()),
      updatedAt: String(row[4] || new Date().toISOString()),
    });
  }

  var kekuatan = [];
  var kekRows = kekuatanSheet.getDataRange().getValues();
  for (var j = 1; j < kekRows.length; j++) {
    var kr = kekRows[j];
    if (!kr[0] && !kr[1]) continue;
    var parsedLantikan = [];
    try {
      parsedLantikan = kr[4] ? JSON.parse(String(kr[4])) : [];
    } catch (err) {
      parsedLantikan = [];
    }
    kekuatan.push({
      id: String(kr[0] || ''),
      namaGuru: String(kr[1] || ''),
      jawatan: String(kr[2] || ''),
      tarikhLantikanJawatan: kr[3] ? formatIsoCell(kr[3]) : undefined,
      senaraiLantikan: Array.isArray(parsedLantikan) ? parsedLantikan : [],
      createdAt: String(kr[7] || new Date().toISOString()),
      updatedAt: String(kr[8] || new Date().toISOString()),
      evidensUrl: kr[9] ? String(kr[9]) : undefined,
      evidensLabel: kr[10] ? String(kr[10]) : undefined,
    });
  }

  var pencapaian = [];
  var penRows = pencapaianSheet.getDataRange().getValues();
  for (var k = 1; k < penRows.length; k++) {
    var pr = penRows[k];
    if (!pr[0] && !pr[6]) continue;
    var tarikhIso = formatIsoCell(pr[2]);
    pencapaian.push({
      id: String(pr[0] || ''),
      timestamp: String(pr[1] || new Date().toISOString()),
      tarikhAktiviti: tarikhIso,
      tahun: Number(pr[3]) || Number(tarikhIso.slice(0, 4)) || new Date().getFullYear(),
      namaGuru: String(pr[4] || ''),
      perananGuru: String(pr[5] || 'Jurulatih'),
      jenisProgram: String(pr[6] || 'Pertandingan'),
      namaAktiviti: String(pr[7] || ''),
      namaMurid: pr[8] ? String(pr[8]) : undefined,
      peringkat: String(pr[9] || 'Daerah'),
      pencapaian: String(pr[10] || ''),
      evidensUrl: pr[11] ? String(pr[11]) : undefined,
      evidensLabel: pr[12] ? String(pr[12]) : undefined,
    });
  }

  return {
    ok: true,
    supportsUpload: true,
    school: 'SK Morib',
    spreadsheetId: SPREADSHEET_ID,
    driveFolderId: DRIVE_FOLDER_ID,
    teachers: teachers,
    kekuatan: kekuatan,
    pencapaian: pencapaian,
  };
}

function formatIsoCell(val) {
  if (!val) return '';
  var tz = Session.getScriptTimeZone() || 'Asia/Kuala_Lumpur';
  if (val instanceof Date || Object.prototype.toString.call(val) === '[object Date]') {
    return Utilities.formatDate(val, tz, 'yyyy-MM-dd');
  }
  var str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    return str.slice(0, 10);
  }
  var dmy = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(str);
  if (dmy) {
    return dmy[3] + '-' + ('0' + dmy[2]).slice(-2) + '-' + ('0' + dmy[1]).slice(-2);
  }
  var parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    return Utilities.formatDate(parsed, tz, 'yyyy-MM-dd');
  }
  return str;
}

function summarizeLantikan(senarai) {
  if (!Array.isArray(senarai)) return '';
  return senarai
    .map(function (l) {
      var extras = [];
      if (l.kategori) extras.push(l.kategori);
      if (l.anjuran) extras.push('Anjuran: ' + l.anjuran);
      if (l.pencapaian) extras.push(l.pencapaian);
      var extraText = extras.length ? ' [' + extras.join(' · ') + ']' : '';
      return (
        (l.jenis || '') +
        ': ' +
        (l.bidang || '') +
        ' (' +
        (l.peringkat || '') +
        ' - ' +
        (l.tarikhLantikan || '') +
        ')' +
        extraText
      );
    })
    .join(' | ');
}

function extractLatestKekuatanYear(rec) {
  var years = [];
  if (rec.tarikhLantikanJawatan) {
    years.push(Number(String(rec.tarikhLantikanJawatan).slice(0, 4)));
  }
  if (Array.isArray(rec.senaraiLantikan)) {
    rec.senaraiLantikan.forEach(function (l) {
      if (l.tarikhLantikan) years.push(Number(String(l.tarikhLantikan).slice(0, 4)));
    });
  }
  years = years.filter(function (y) { return !isNaN(y) && y > 1990; });
  return years.length ? Math.max.apply(null, years) : new Date().getFullYear();
}

function findRowById(sheet, id) {
  var values = sheet.getDataRange().getValues();
  for (var i = 1; i < values.length; i++) {
    if (String(values[i][0]) === String(id)) {
      return i + 1;
    }
  }
  return -1;
}

function handleUploadEvidens(body) {
  var allowedMimes = {
    'application/pdf': true,
    'image/png': true,
    'image/jpeg': true,
    'image/jpg': true,
    'image/webp': true,
  };
  var mimeType = String(body.mimeType || '').toLowerCase();
  if (!allowedMimes[mimeType]) {
    return { ok: false, error: 'Hanya fail PDF, PNG, JPG atau WEBP dibenarkan.' };
  }
  var rawBase64 = String(body.dataBase64 || '');
  if (!rawBase64) {
    return { ok: false, error: 'Kandungan fail tidak sah.' };
  }
  var base64Part = rawBase64.indexOf(',') !== -1 ? rawBase64.split(',')[1] : rawBase64;
  var bytes = Utilities.base64Decode(base64Part);
  if (!bytes || bytes.length === 0 || bytes.length > 5 * 1024 * 1024) {
    return { ok: false, error: 'Saiz fail mestilah antara 1 byte hingga 5MB.' };
  }

  var safeName = String(body.fileName || 'Sijil_SKAS').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100);
  var folderId = String(body.folderId || DRIVE_FOLDER_ID);
  var folder = DriveApp.getFolderById(folderId);
  var blob = Utilities.newBlob(bytes, mimeType, safeName);
  var file = folder.createFile(blob);
  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (err) {
    // Sesetengah domain KPM mungkin mengehadkan perkongsian awam; kekalkan pautan fail Drive
  }

  return {
    ok: true,
    url: file.getUrl(),
    label: safeName,
  };
}

function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) || 'getAll';
  if (action === 'ping' || action === 'getAll') {
    return jsonResponse(getAllPayload());
  }
  return jsonResponse({ ok: false, error: 'Tindakan GET tidak dikenali.' });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var action = body.action || '';

    if (action === 'uploadEvidens') {
      return jsonResponse(handleUploadEvidens(body));
    }

    var ss = getTargetSpreadsheet();
    var guruSheet = ensureSheet(ss, SHEET_GURU, HEADERS_GURU);
    var kekuatanSheet = ensureSheet(ss, SHEET_KEKUATAN, HEADERS_KEKUATAN);
    var pencapaianSheet = ensureSheet(ss, SHEET_PENCAPAIAN, HEADERS_PENCAPAIAN);

    if (action === 'syncAll') {
      var payload = body.payload || {};
      rewriteSheet(guruSheet, HEADERS_GURU, (payload.teachers || []).map(teacherToRow));
      rewriteSheet(kekuatanSheet, HEADERS_KEKUATAN, (payload.kekuatan || []).map(kekuatanToRow));
      rewriteSheet(pencapaianSheet, HEADERS_PENCAPAIAN, (payload.pencapaian || []).map(pencapaianToRow));
      return jsonResponse({ ok: true, synced: true });
    }

    if (action === 'seedTeachers') {
      var existingRows = guruSheet.getLastRow();
      if (existingRows <= 1 && Array.isArray(body.teachers)) {
        body.teachers.forEach(function (t) {
          guruSheet.appendRow(teacherToRow(t));
        });
      }
      return jsonResponse(getAllPayload());
    }

    if (action === 'createTeacher') {
      guruSheet.appendRow(teacherToRow(body.record));
      return jsonResponse({ ok: true, record: body.record });
    }
    if (action === 'updateTeacher') {
      var tRow = findRowById(guruSheet, body.record.id);
      if (tRow === -1) return jsonResponse({ ok: false, error: 'Guru tidak dijumpai.' });
      guruSheet.getRange(tRow, 1, 1, HEADERS_GURU.length).setValues([teacherToRow(body.record)]);
      return jsonResponse({ ok: true, record: body.record });
    }
    if (action === 'deleteTeacher') {
      var tdRow = findRowById(guruSheet, body.id);
      if (tdRow !== -1) guruSheet.deleteRow(tdRow);
      return jsonResponse({ ok: true, deleted: true });
    }

    if (action === 'createKekuatan') {
      kekuatanSheet.appendRow(kekuatanToRow(body.record));
      return jsonResponse({ ok: true, record: body.record });
    }
    if (action === 'updateKekuatan') {
      var kRow = findRowById(kekuatanSheet, body.record.id);
      if (kRow === -1) return jsonResponse({ ok: false, error: 'Rekod kekuatan tidak dijumpai.' });
      kekuatanSheet.getRange(kRow, 1, 1, HEADERS_KEKUATAN.length).setValues([kekuatanToRow(body.record)]);
      return jsonResponse({ ok: true, record: body.record });
    }
    if (action === 'deleteKekuatan') {
      var kdRow = findRowById(kekuatanSheet, body.id);
      if (kdRow !== -1) kekuatanSheet.deleteRow(kdRow);
      return jsonResponse({ ok: true, deleted: true });
    }

    if (action === 'createPencapaian') {
      pencapaianSheet.appendRow(pencapaianToRow(body.record));
      return jsonResponse({ ok: true, record: body.record });
    }
    if (action === 'updatePencapaian') {
      var pRow = findRowById(pencapaianSheet, body.record.id);
      if (pRow === -1) return jsonResponse({ ok: false, error: 'Rekod pencapaian tidak dijumpai.' });
      pencapaianSheet.getRange(pRow, 1, 1, HEADERS_PENCAPAIAN.length).setValues([pencapaianToRow(body.record)]);
      return jsonResponse({ ok: true, record: body.record });
    }
    if (action === 'deletePencapaian') {
      var pdRow = findRowById(pencapaianSheet, body.id);
      if (pdRow !== -1) pencapaianSheet.deleteRow(pdRow);
      return jsonResponse({ ok: true, deleted: true });
    }

    return jsonResponse({ ok: false, error: 'Tindakan POST tidak dikenali.' });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    lock.releaseLock();
  }
}

function rewriteSheet(sheet, headers, rows) {
  sheet.clearContents();
  sheet.appendRow(headers);
  var headerRange = sheet.getRange(1, 1, 1, headers.length);
  headerRange.setFontWeight('bold');
  headerRange.setBackground('#0f172a');
  headerRange.setFontColor('#ffffff');
  if (rows.length > 0) {
    sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
  }
}

function teacherToRow(t) {
  return [t.id || '', t.nama || '', t.noKp || '', t.createdAt || '', t.updatedAt || ''];
}

function kekuatanToRow(k) {
  return [
    k.id || '',
    k.namaGuru || '',
    k.jawatan || '',
    k.tarikhLantikanJawatan || '',
    JSON.stringify(k.senaraiLantikan || []),
    summarizeLantikan(k.senaraiLantikan),
    extractLatestKekuatanYear(k),
    k.createdAt || '',
    k.updatedAt || '',
    k.evidensUrl || '',
    k.evidensLabel || '',
  ];
}

function pencapaianToRow(p) {
  return [
    p.id || '',
    p.timestamp || '',
    p.tarikhAktiviti || '',
    p.tahun || '',
    p.namaGuru || '',
    p.perananGuru || '',
    p.jenisProgram || '',
    p.namaAktiviti || '',
    p.namaMurid || '',
    p.peringkat || '',
    p.pencapaian || '',
    p.evidensUrl || '',
    p.evidensLabel || '',
  ];
}
