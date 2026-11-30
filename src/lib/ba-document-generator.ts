import JSZip from 'jszip';
import { jsPDF } from 'jspdf';
import { formatDateId, type BaDocumentType, type BaSurveiRecord, type LopMbbRow } from './dummy-mbb';

function getBaDocTitle(jenisBa?: BaDocumentType): string {
  switch (jenisBa) {
    case 'BA Aanwijzing':
      return 'BERITA ACARA AANWIJZING';
    case 'BA UT':
      return 'BERITA ACARA UJI TERIMA (UT)';
    case 'BAST':
      return 'BERITA ACARA SERAH TERIMA (BAST)';
    case 'BA Rekonsiliasi':
      return 'BERITA ACARA REKONSILIASI';
    case 'BA Survei':
    default:
      return 'BERITA ACARA SURVEI';
  }
}

function getBaActivityVerb(jenisBa?: BaDocumentType): string {
  switch (jenisBa) {
    case 'BA Aanwijzing':
      return 'Aanwijzing';
    case 'BA UT':
      return 'Uji Terima (UT)';
    case 'BAST':
      return 'Serah Terima (BAST)';
    case 'BA Rekonsiliasi':
      return 'Rekonsiliasi';
    case 'BA Survei':
    default:
      return 'Survei';
  }
}

function numberToIndonesianWords(n: number): string {
  const units = [
    '',
    'Satu',
    'Dua',
    'Tiga',
    'Empat',
    'Lima',
    'Enam',
    'Tujuh',
    'Delapan',
    'Sembilan',
    'Sepuluh',
    'Sebelas',
  ];
  if (n < 12) return units[n];
  if (n < 20) return `${units[n - 10]} Belas`;
  if (n < 100) {
    const tens = Math.floor(n / 10);
    const rem = n % 10;
    return `${units[tens]} Puluh${rem > 0 ? ` ${units[rem]}` : ''}`;
  }
  if (n < 200) return `Seratus${n > 100 ? ` ${numberToIndonesianWords(n - 100)}` : ''}`;
  if (n < 1000) {
    const hundreds = Math.floor(n / 100);
    const rem = n % 100;
    return `${units[hundreds]} Ratus${rem > 0 ? ` ${numberToIndonesianWords(rem)}` : ''}`;
  }
  if (n < 2000) return `Seribu${n > 1000 ? ` ${numberToIndonesianWords(n - 1000)}` : ''}`;
  const thousands = Math.floor(n / 1000);
  const rem = n % 1000;
  return `${numberToIndonesianWords(thousands)} Ribu${rem > 0 ? ` ${numberToIndonesianWords(rem)}` : ''}`;
}

function getBaDateParts(dateStr: string): {
  hari: string;
  tanggalKata: string;
  bulan: string;
  tahunKata: string;
} {
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) {
    return { hari: '-', tanggalKata: '-', bulan: '-', tahunKata: '-' };
  }
  const hariList = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jum’at', 'Sabtu'];
  const bulanList = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  return {
    hari: hariList[d.getDay()],
    tanggalKata: numberToIndonesianWords(d.getDate()),
    bulan: bulanList[d.getMonth()],
    tahunKata: numberToIndonesianWords(d.getFullYear()),
  };
}

async function fetchAsDataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

async function fetchAsUint8Array(url: string): Promise<Uint8Array | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    return new Uint8Array(buf);
  } catch {
    return null;
  }
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array | null {
  try {
    const base64 = dataUrl.split(',')[1];
    if (!base64) return null;
    const bin = atob(base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

export async function generateBaPdfBlob(
  ba: BaSurveiRecord,
  row: LopMbbRow,
  boqCount: number
): Promise<Blob> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = 210;
  const margin = 25.4; // 1440 twips = 1 inch = 25.4 mm
  const contentW = pageW - margin * 2;

  const [logoLeft, logoRight] = await Promise.all([
    fetchAsDataUrl('/ba-logos/logo-left.png'),
    fetchAsDataUrl('/ba-logos/logo-right.jpg'),
  ]);

  const drawHeader = () => {
    if (logoLeft) {
      try {
        // Exact aspect from Format BA Survei.docx: 754380 x 754380 EMU (~21mm x 21mm)
        doc.addImage(logoLeft, 'PNG', margin, 6, 21, 21);
      } catch {
        // Ignore image error
      }
    }
    if (logoRight) {
      try {
        // Exact aspect from Format BA Survei.docx: 1341655 x 396240 EMU (~37.3mm x 11mm)
        doc.addImage(logoRight, 'JPEG', pageW - margin - 37.3, 10.5, 37.3, 11);
      } catch {
        // Ignore image error
      }
    }
  };

  drawHeader();

  let y = 34;
  const title = getBaDocTitle(ba.jenisBa);
  const verb = getBaActivityVerb(ba.jenisBa);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(title, pageW / 2, y, { align: 'center' });
  y += 10;

  // Info table (borderless, matching TBL[1])
  doc.setFontSize(10.5);
  const labelW = 34;
  const infoRows: Array<[string, string]> = [
    ['Pekerjaan', ba.pekerjaan || 'Pengadaan dan Pemasangan OSP FO (Outside Plant Fiber Optic) FTTx TIF'],
    ['TIF Area', ba.tifArea || row.district],
    ['Regional', ba.regional || row.region],
    ['Pelaksana', ba.pelaksana || 'PT Mitra Akses Insani'],
  ];

  for (const [k, v] of infoRows) {
    doc.setFont('helvetica', 'normal');
    doc.text(k, margin, y);
    const wrapped = doc.splitTextToSize(`: ${v}`, contentW - labelW);
    doc.text(wrapped, margin + labelW, y);
    y += Math.max(1, wrapped.length) * 5.2;
  }

  y += 4;

  // Opening paragraph (justified)
  const dp = getBaDateParts(ba.tanggalSurvei);
  const pekerjaanTxt =
    ba.pekerjaan || 'Pengadaan dan Pemasangan OSP FO (Outside Plant Fiber Optic) FTTx TIF';
  const startTxt = formatDateId(ba.tanggalMulaiSurvei || ba.tanggalSurvei);
  const endTxt = formatDateId(ba.tanggalSelesaiSurvei || ba.tanggalSurvei);
  const para = `Pada hari ini ${dp.hari} tanggal ${dp.tanggalKata} bulan ${dp.bulan} tahun ${dp.tahunKata}, yang bertanda tangan dibawah ini telah melaksanakan ${verb} Pekerjaan ${pekerjaanTxt} antara pihak PT. Telkom Infrastruktur Indonesia dan ${
    ba.pelaksana || 'PT Mitra Akses Insani'
  } yang dilaksanakan mulai tanggal ${startTxt} s/d ${endTxt} dengan sebagai berikut:`;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  const paraLines = doc.splitTextToSize(para, contentW);
  doc.text(paraLines, margin, y, { align: 'justify', maxWidth: contentW });
  y += paraLines.length * 5.2 + 5;

  // Route subtitle (bold)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(ba.judulRute || row.lop, margin, y);
  y += 6;

  // Technical table (borderless, matching TBL[5])
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  const techLabelW = 42;
  const techRows: Array<[string, string]> = [
    ['Panjang Alur', ba.panjangAlur || `${row.jarakAwal}m`],
    ['Kebutuhan Kabel', ba.kebutuhanKabel || '-'],
    ['Detil BOQ', `${ba.detilBoqKet || 'Terlampir'} (${boqCount} Designator)`],
  ];
  if (ba.catatan && ba.catatan !== '-') {
    techRows.push(['Catatan', ba.catatan]);
  }
  for (const [k, v] of techRows) {
    doc.text(k, margin, y);
    const wrapped = doc.splitTextToSize(`: ${v}`, contentW - techLabelW);
    doc.text(wrapped, margin + techLabelW, y);
    y += Math.max(1, wrapped.length) * 5.2;
  }

  y += 14;

  // Signature block (3-col layout matching TBL[8])
  const leftCenter = margin + 36;
  const rightCenter = pageW - margin - 36;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.text(
    ba.kotaTanggal || `${row.district}, ${formatDateId(ba.tanggalSurvei)}`,
    rightCenter,
    y,
    { align: 'center' }
  );
  y += 6;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('PT. TELKOM INFRASTRUKTUR INDONESIA', leftCenter, y, { align: 'center' });
  doc.text('PT MITRA AKSES INSANI', rightCenter, y, { align: 'center' });
  y += 26;

  doc.text(ba.tifSignerName || 'SUNEDY ABDILA', leftCenter, y, { align: 'center' });
  doc.text(ba.maiSignerName || 'HARUN PARINDURI', rightCenter, y, { align: 'center' });
  y += 4.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(ba.tifSignerId || '850030', leftCenter, y, { align: 'center' });
  doc.text(ba.maiSignerRole || 'SITE MANAGER', rightCenter, y, { align: 'center' });

  // Page 2: Photo Evidence, KML Plan, KML Survei, Alat Survei
  if ((ba.jenisBa || 'BA Survei') === 'BA Survei') {
    doc.addPage();
    drawHeader();
    y = 34;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Photo Evidence', pageW / 2, y, { align: 'center' });
    y += 6;

    const photos = ba.photoEvidences || [];
    const cols = 3;
    const gap = 3;
    const cellW = (contentW - gap * (cols - 1)) / cols;
    const cellH = 38;
    const totalSlots = Math.max(3, Math.ceil(photos.length / cols) * cols);

    for (let i = 0; i < totalSlots; i++) {
      const col = i % cols;
      const r = Math.floor(i / cols);
      const px = margin + col * (cellW + gap);
      const py = y + r * (cellH + gap);

      doc.setDrawColor(190);
      doc.rect(px, py, cellW, cellH);

      if (photos[i]) {
        try {
          const fmt = photos[i].includes('image/png') ? 'PNG' : 'JPEG';
          doc.addImage(photos[i], fmt, px + 0.5, py + 0.5, cellW - 1, cellH - 1);
        } catch {
          // Ignore invalid image
        }
      } else {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(150);
        doc.text(`Foto ${i + 1}`, px + cellW / 2, py + cellH / 2, { align: 'center' });
        doc.setTextColor(0);
      }
    }

    const photoRows = Math.ceil(totalSlots / cols);
    y += photoRows * (cellH + gap) + 10;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('.KML Plan', pageW / 2, y, { align: 'center' });
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    const kmlPlanSummary = ba.kmlPlanData
      ? `${ba.kmlPlanData.fileName} — Panjang: ${ba.kmlPlanData.totalDistanceMeters.toLocaleString(
          'id-ID'
        )} m (${ba.kmlPlanData.points.length} titik, ${ba.kmlPlanData.lines.length} jalur)`
      : ba.kmlPlanFile || '-';
    doc.text(kmlPlanSummary, pageW / 2, y, { align: 'center' });
    y += 10;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('.KML Survei', pageW / 2, y, { align: 'center' });
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    const kmlSurveiSummary = ba.kmlSurveiData
      ? `${ba.kmlSurveiData.fileName} — Panjang: ${ba.kmlSurveiData.totalDistanceMeters.toLocaleString(
          'id-ID'
        )} m (${ba.kmlSurveiData.points.length} titik, ${ba.kmlSurveiData.lines.length} jalur)`
      : ba.kmlSurveiFile || '-';
    doc.text(kmlSurveiSummary, pageW / 2, y, { align: 'center' });
    y += 10;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Alat Survei', pageW / 2, y, { align: 'center' });
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(ba.alatSurvei || '-', pageW / 2, y, { align: 'center' });
  }

  return doc.output('blob');
}

export async function generateBaDocxBlob(
  ba: BaSurveiRecord,
  row: LopMbbRow,
  boqCount: number
): Promise<Blob> {
  const res = await fetch('/templates/Format-BA-Survei.docx');
  if (!res.ok) {
    throw new Error('Template Format-BA-Survei.docx tidak ditemukan.');
  }
  const arrayBuf = await res.arrayBuffer();
  const zip = await JSZip.loadAsync(arrayBuf);
  const docXmlStr = await zip.file('word/document.xml')?.async('string');
  if (!docXmlStr) {
    throw new Error('Isi word/document.xml tidak valid.');
  }

  const W_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(docXmlStr, 'application/xml');
  const body = xmlDoc.getElementsByTagNameNS(W_NS, 'body')[0];
  if (!body) {
    throw new Error('Element w:body tidak ditemukan.');
  }

  const title = getBaDocTitle(ba.jenisBa);
  const verb = getBaActivityVerb(ba.jenisBa);
  const dp = getBaDateParts(ba.tanggalSurvei);
  const pekerjaanTxt =
    ba.pekerjaan || 'Pengadaan dan Pemasangan OSP FO (Outside Plant Fiber Optic) FTTx TIF';
  const tifAreaTxt = ba.tifArea || row.district;
  const regionalTxt = ba.regional || row.region;
  const pelaksanaTxt = ba.pelaksana || 'PT Mitra Akses Insani';
  const startTxt = formatDateId(ba.tanggalMulaiSurvei || ba.tanggalSurvei);
  const endTxt = formatDateId(ba.tanggalSelesaiSurvei || ba.tanggalSurvei);
  const judulRuteTxt = ba.judulRute || row.lop;
  const panjangAlurTxt = ba.panjangAlur || `${row.jarakAwal}m`;
  const kebutuhanKabelTxt = ba.kebutuhanKabel || '-';
  const detilBoqTxt = `${ba.detilBoqKet || 'Terlampir'} (${boqCount} Designator)`;
  const kotaTanggalTxt = ba.kotaTanggal || `${row.district}, ${formatDateId(ba.tanggalSurvei)}`;
  const tifSignerNameTxt = ba.tifSignerName || 'SUNEDY ABDILA';
  const tifSignerIdTxt = ba.tifSignerId || '850030';
  const maiSignerNameTxt = ba.maiSignerName || 'HARUN PARINDURI';
  const maiSignerRoleTxt = ba.maiSignerRole || 'SITE MANAGER';

  const setFirstTextClearRest = (el: Element | undefined, newText: string) => {
    if (!el) return;
    const tNodes = Array.from(el.getElementsByTagNameNS(W_NS, 't'));
    if (tNodes.length === 0) return;
    tNodes[0].textContent = newText;
    for (let i = 1; i < tNodes.length; i++) {
      tNodes[i].textContent = '';
    }
  };

  const setParagraphPlainText = (pEl: Element | undefined, text: string) => {
    if (!pEl) return;
    const existingT = pEl.getElementsByTagNameNS(W_NS, 't')[0];
    if (existingT) {
      existingT.textContent = text;
      return;
    }
    const r = xmlDoc.createElementNS(W_NS, 'w:r');
    const t = xmlDoc.createElementNS(W_NS, 'w:t');
    t.textContent = text;
    r.appendChild(t);
    pEl.appendChild(r);
  };

  const bodyChildren = Array.from(body.children);

  // 0: Title paragraph ('BERITA ACARA SURVEI')
  setFirstTextClearRest(bodyChildren[0], title);

  // 1: Info table (Pekerjaan, TIF Area, Regional, Pelaksana)
  const tbl1 = bodyChildren[1];
  if (tbl1) {
    const rows = Array.from(tbl1.getElementsByTagNameNS(W_NS, 'tr'));
    const vals = [pekerjaanTxt, tifAreaTxt, regionalTxt, pelaksanaTxt];
    rows.forEach((tr, idx) => {
      const cells = Array.from(tr.getElementsByTagNameNS(W_NS, 'tc'));
      if (cells[1] && vals[idx] !== undefined) {
        setFirstTextClearRest(cells[1], `: ${vals[idx]}`);
      }
    });
  }

  // 3: Opening paragraph
  const p3 = bodyChildren[3];
  if (p3) {
    const tNodes = Array.from(p3.getElementsByTagNameNS(W_NS, 't'));
    for (const t of tNodes) {
      const val = t.textContent || '';
      if (val === 'Jum’at') t.textContent = dp.hari;
      else if (val === 'Tiga Puluh') t.textContent = dp.tanggalKata;
      else if (val === 'Oktober') t.textContent = dp.bulan;
      else if (val === 'Dua ribu dua puluh Enam') t.textContent = dp.tahunKata;
      else if (val.includes('melaksanakan Surve')) t.textContent = `, yang bertanda tangan dibawah ini telah melaksanakan ${verb}`;
      else if (val === 'i') t.textContent = '';
      else if (val.includes('Pekerjaan Pengadaan dan Pemasangan')) t.textContent = ' Pekerjaan ';
      else if (val === 'OSP FO (Outside Plant Fiber Optic) FTTx TIF') t.textContent = pekerjaanTxt;
      else if (val.includes('dan PT. Mitra Akses Insani yang dilaksanakan')) {
        t.textContent = ` dan ${pelaksanaTxt} yang dilaksanakan mulai tanggal `;
      } else if (val === '19 Oktober 2026') t.textContent = startTxt;
      else if (val === '29 Oktober ') t.textContent = endTxt;
      else if (val.startsWith('2026 dengan sebagai berikut')) t.textContent = ' dengan sebagai berikut:';
    }
  }

  // 4: Route subtitle ('MDX054 Catuan to MDX054')
  setFirstTextClearRest(bodyChildren[4], judulRuteTxt);

  // 5: Technical table (Panjang Alur, Kebutuhan Kabel, Detil BOQ)
  const tbl5 = bodyChildren[5];
  if (tbl5) {
    const rows = Array.from(tbl5.getElementsByTagNameNS(W_NS, 'tr'));
    const vals = [panjangAlurTxt, kebutuhanKabelTxt, detilBoqTxt];
    rows.forEach((tr, idx) => {
      const cells = Array.from(tr.getElementsByTagNameNS(W_NS, 'tc'));
      if (cells[1] && vals[idx] !== undefined) {
        setFirstTextClearRest(cells[1], `: ${vals[idx]}`);
      }
    });
  }

  // 8: Signature table
  const tbl8 = bodyChildren[8];
  if (tbl8) {
    const tNodes = Array.from(tbl8.getElementsByTagNameNS(W_NS, 't'));
    for (const t of tNodes) {
      const val = t.textContent || '';
      if (val === 'Medan, Oktober 2026') t.textContent = kotaTanggalTxt;
      else if (val === 'SUNEDY ABDILA') t.textContent = tifSignerNameTxt;
      else if (val === '850030') t.textContent = tifSignerIdTxt;
      else if (val === 'HARUN PARINDURI') t.textContent = maiSignerNameTxt;
      else if (val === 'SITE MANAGER') t.textContent = maiSignerRoleTxt;
    }
  }

  // 16, 19, 22: Optional text summaries under .KML Plan, .KML Survei, Alat Survei
  const kmlPlanSummary = ba.kmlPlanData
    ? `${ba.kmlPlanData.fileName} (${ba.kmlPlanData.totalDistanceMeters.toLocaleString('id-ID')} m)`
    : ba.kmlPlanFile || '';
  const kmlSurveiSummary = ba.kmlSurveiData
    ? `${ba.kmlSurveiData.fileName} (${ba.kmlSurveiData.totalDistanceMeters.toLocaleString('id-ID')} m)`
    : ba.kmlSurveiFile || '';

  if (kmlPlanSummary) setParagraphPlainText(bodyChildren[16], kmlPlanSummary);
  if (kmlSurveiSummary) setParagraphPlainText(bodyChildren[19], kmlSurveiSummary);
  if (ba.alatSurvei) setParagraphPlainText(bodyChildren[22], ba.alatSurvei);

  const serializer = new XMLSerializer();
  const updatedXml = serializer.serializeToString(xmlDoc);
  zip.file('word/document.xml', updatedXml);

  return await zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
}
