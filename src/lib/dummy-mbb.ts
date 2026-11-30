export type TpasPermitStatus =
  | 'Approved'
  | 'In Progress'
  | 'Pending'
  | 'Need Revision'
  | 'N/A';

export interface LopMbbRow {
  id: string;
  lop: string;
  region: string;
  district: string;
  sto: string;
  tematik: string;
  batch: string;
  tanggalWo: string;
  nilaiAwal: number;
  jarakAwal: number;
  catuanAwal: string;
  nilaiSurvei: number;
  nilaiPrelim: number;
  milestoneTower: string;
  kategoriTower: string;
  targetRfi: string;
  milestone: string;
  subMilestone: string;
  kendala: string;
  target: string;
  rfs: string;
  detilProgress: string;
  barProgress: number;
  mandor: string;
  picMai: string;
  evSurvei: string;
  kmlExisting: string;
  dataTeknis: string;
  boq: string;
  baSurvei: string;
  rekonsiliasi: string;
  perizinan: string;
  otdr: string;
  ut: string;
  bast: string;
  mos: string;
  oa: string;
  tpasPermit: TpasPermitStatus;
}

export interface ColumnDef {
  key: keyof LopMbbRow;
  label: string;
  width: number;
  align?: 'left' | 'right' | 'center';
}

export interface ChangeLogEntry {
  id: string;
  rowId: string;
  fieldLabel: string;
  oldValue: string;
  newValue: string;
  changedAt: string;
}

export interface WbsTaskItem {
  id: string;
  parentId: string | null;
  wbsCode: string;
  task: string;
  weight: number;
  actualWeight: number;
  planStart: string;
  planEnd: string;
  actualStart: string;
  actualEnd: string;
}

export const calcCalendarDays = (start: string, end: string): number => {
  if (!start || !end) return 0;
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  if (Number.isNaN(s) || Number.isNaN(e) || e < s) return 0;
  return Math.round((e - s) / 86400000) + 1;
};

export const calcWorkDays = (start: string, end: string): number => {
  if (!start || !end) return 0;
  const s = new Date(start);
  const e = new Date(end);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return 0;
  let count = 0;
  const cur = new Date(s);
  while (cur <= e) {
    const day = cur.getDay();
    if (day !== 0 && day !== 6) count++;
    cur.setDate(cur.getDate() + 1);
  }
  return count;
};

export interface BoqMasterItem {
  designator: string;
  uraian: string;
  kategori: string;
  satuan: string;
  hargaSatuan: number;
}

export interface LopBoqItem {
  id: string;
  designator: string;
  uraian: string;
  kategori: string;
  satuan: string;
  qty: number;
  hargaSatuan: number;
  keterangan: string;
}

export interface BaSurveiRecord {
  id: string;
  nomorBa: string;
  tanggalSurvei: string;
  pelaksana: string;
  catatan: string;
  status: 'Draft' | 'Submitted' | 'Signed';
}

export const MBB_COLUMNS: ColumnDef[] = [
  { key: 'lop', label: 'LOP', width: 220 },
  { key: 'region', label: 'Region', width: 130 },
  { key: 'district', label: 'District', width: 140 },
  { key: 'sto', label: 'STO', width: 100 },
  { key: 'tematik', label: 'Tematik', width: 140 },
  { key: 'batch', label: 'Batch', width: 100 },
  { key: 'tanggalWo', label: 'Tanggal WO', width: 130 },
  { key: 'nilaiAwal', label: 'Nilai Awal', width: 150, align: 'right' },
  { key: 'jarakAwal', label: 'Jarak Awal', width: 120, align: 'right' },
  { key: 'catuanAwal', label: 'Catuan Awal', width: 140 },
  { key: 'nilaiSurvei', label: 'Nilai Survei', width: 150, align: 'right' },
  { key: 'nilaiPrelim', label: 'Nilai Prelim', width: 150, align: 'right' },
  { key: 'milestoneTower', label: 'Milestone Tower', width: 160 },
  { key: 'kategoriTower', label: 'Kategori Tower', width: 140 },
  { key: 'targetRfi', label: 'Target RFI', width: 130 },
  { key: 'milestone', label: 'Milestone', width: 190 },
  { key: 'subMilestone', label: 'Sub Milestone', width: 240 },
  { key: 'kendala', label: 'Kendala', width: 260 },
  { key: 'target', label: 'Target', width: 130 },
  { key: 'rfs', label: 'RFS', width: 130 },
  { key: 'detilProgress', label: 'Detil Progress', width: 280 },
  { key: 'barProgress', label: 'Bar Progress', width: 160 },
  { key: 'mandor', label: 'Mandor', width: 195 },
  { key: 'picMai', label: 'PIC MAI', width: 185 },
  { key: 'evSurvei', label: 'Ev. Survei', width: 175 },
  { key: 'kmlExisting', label: 'KML Existing', width: 170 },
  { key: 'dataTeknis', label: 'Data Teknis', width: 165 },
  { key: 'boq', label: 'BOQ', width: 135 },
  { key: 'baSurvei', label: 'BA Survei', width: 145 },
  { key: 'rekonsiliasi', label: 'Rekonsiliasi', width: 145 },
  { key: 'perizinan', label: 'Perizinan', width: 195 },
  { key: 'otdr', label: 'OTDR', width: 195 },
  { key: 'ut', label: 'UT', width: 130 },
  { key: 'bast', label: 'BAST', width: 130 },
  { key: 'mos', label: 'MOS', width: 130 },
  { key: 'oa', label: 'OA', width: 130 },
  { key: 'tpasPermit', label: 'TPAS/Permit', width: 160 },
];

export const INITIAL_DUMMY_MBB_DATA: LopMbbRow[] = [
  {
    id: 'mbb-1',
    lop: 'LOP-MBB-MDN-001 / Site Medan Timur',
    region: 'Regional 1',
    district: 'Medan',
    sto: 'MDN',
    tematik: 'B2S Macro',
    batch: 'Batch 1',
    tanggalWo: '2026-09-12',
    nilaiAwal: 485000000,
    jarakAwal: 3250,
    catuanAwal: 'ODC-MDN-FA01',
    nilaiSurvei: 512000000,
    nilaiPrelim: 498000000,
    milestoneTower: 'Ready For Installation',
    kategoriTower: 'Greenfield 42m',
    targetRfi: '2026-10-20',
    milestone: 'Implementation',
    subMilestone: 'Penarikan Kabel FO',
    kendala: 'Menunggu izin galian PU kota',
    target: '2026-11-15',
    rfs: 'On Track',
    detilProgress: 'Galian 2.400m / 3.250m selesai',
    barProgress: 74,
    mandor: 'CV Karya Mandiri',
    picMai: 'Andi Pratama',
    evSurvei: 'Lengkap',
    kmlExisting: 'Available',
    dataTeknis: 'Verified',
    boq: 'Approved',
    baSurvei: 'Signed',
    rekonsiliasi: 'In Progress',
    perizinan: 'Proses Pemda',
    otdr: 'Pending',
    ut: '2026-11-10',
    bast: '2026-11-20',
    mos: '2026-10-02',
    oa: '2026-11-25',
    tpasPermit: 'In Progress',
  },
  {
    id: 'mbb-2',
    lop: 'LOP-MBB-PKU-004 / Site Pekanbaru Selatan',
    region: 'Regional 1',
    district: 'Pekanbaru',
    sto: 'PKU',
    tematik: 'Colo TP',
    batch: 'Batch 1',
    tanggalWo: '2026-08-25',
    nilaiAwal: 320000000,
    jarakAwal: 1850,
    catuanAwal: 'ODP-PKU-FB08',
    nilaiSurvei: 315000000,
    nilaiPrelim: 318000000,
    milestoneTower: 'OA Done',
    kategoriTower: 'Rooftop 18m',
    targetRfi: '2026-09-30',
    milestone: 'Closing',
    subMilestone: 'BAST & Rekonsiliasi',
    kendala: '-',
    target: '2026-10-15',
    rfs: 'RFS Done',
    detilProgress: 'Splicing & OTDR selesai 100%',
    barProgress: 100,
    mandor: 'PT Sinar Fiber',
    picMai: 'Budi Santoso',
    evSurvei: 'Lengkap',
    kmlExisting: 'Available',
    dataTeknis: 'Verified',
    boq: 'Approved',
    baSurvei: 'Signed',
    rekonsiliasi: 'Done',
    perizinan: 'Clear',
    otdr: 'Pass',
    ut: '2026-10-08',
    bast: '2026-10-14',
    mos: '2026-09-10',
    oa: '2026-10-18',
    tpasPermit: 'Approved',
  },
  {
    id: 'mbb-3',
    lop: 'LOP-MBB-JKT-012 / Site Bekasi Barat',
    region: 'Regional 2',
    district: 'Bekasi',
    sto: 'BKS',
    tematik: 'Capacity Upgrade',
    batch: 'Batch 2',
    tanggalWo: '2026-10-01',
    nilaiAwal: 610000000,
    jarakAwal: 4100,
    catuanAwal: 'ODC-BKS-FC12',
    nilaiSurvei: 645000000,
    nilaiPrelim: 625000000,
    milestoneTower: 'Foundation',
    kategoriTower: 'Monopole 30m',
    targetRfi: '2026-11-05',
    milestone: 'DRM',
    subMilestone: 'Finalisasi BOQ & KML',
    kendala: 'Revisi jalur crossing tol',
    target: '2026-12-01',
    rfs: 'At Risk',
    detilProgress: 'Menunggu approval BOQ revisi',
    barProgress: 35,
    mandor: 'CV Jaya Konstruksi',
    picMai: 'Citra Dewi',
    evSurvei: 'Lengkap',
    kmlExisting: 'Revisi',
    dataTeknis: 'Draft',
    boq: 'Review',
    baSurvei: 'Signed',
    rekonsiliasi: 'Not Started',
    perizinan: 'Submit Jasa Marga',
    otdr: 'Not Started',
    ut: '2026-11-24',
    bast: '2026-12-05',
    mos: '2026-10-28',
    oa: '2026-12-10',
    tpasPermit: 'Need Revision',
  },
  {
    id: 'mbb-4',
    lop: 'LOP-MBB-BDG-007 / Site Cimahi Tengah',
    region: 'Regional 3',
    district: 'Bandung',
    sto: 'CMI',
    tematik: 'New Site MBB',
    batch: 'Batch 2',
    tanggalWo: '2026-10-10',
    nilaiAwal: 275000000,
    jarakAwal: 1420,
    catuanAwal: 'ODC-CMI-FA03',
    nilaiSurvei: 280000000,
    nilaiPrelim: 278000000,
    milestoneTower: 'Erection',
    kategoriTower: 'Greenfield 36m',
    targetRfi: '2026-11-12',
    milestone: 'Material Delivery',
    subMilestone: 'Waiting MOS Gudang',
    kendala: 'Kabel 48C menunggu kedatangan PO',
    target: '2026-11-28',
    rfs: 'On Track',
    detilProgress: 'Tiang eksisting siap, tunggu material kabel',
    barProgress: 52,
    mandor: 'PT Mitra Jaringan',
    picMai: 'Dedi Kurniawan',
    evSurvei: 'Lengkap',
    kmlExisting: 'Available',
    dataTeknis: 'Verified',
    boq: 'Approved',
    baSurvei: 'Signed',
    rekonsiliasi: 'Not Started',
    perizinan: 'Clear',
    otdr: 'Not Started',
    ut: '2026-11-22',
    bast: '2026-11-30',
    mos: '2026-11-02',
    oa: '2026-12-04',
    tpasPermit: 'Pending',
  },
  {
    id: 'mbb-5',
    lop: 'LOP-MBB-SBY-019 / Site Sidoarjo Timur',
    region: 'Regional 5',
    district: 'Sidoarjo',
    sto: 'SDA',
    tematik: 'B2S Macro',
    batch: 'Batch 3',
    tanggalWo: '2026-10-18',
    nilaiAwal: 410000000,
    jarakAwal: 2680,
    catuanAwal: 'ODC-SDA-FB02',
    nilaiSurvei: 0,
    nilaiPrelim: 405000000,
    milestoneTower: 'SITAC',
    kategoriTower: 'Greenfield 42m',
    targetRfi: '2026-12-01',
    milestone: 'Survey',
    subMilestone: 'Aanwijzing & Survei Lapangan',
    kendala: 'Belum ada kendala',
    target: '2026-12-20',
    rfs: 'On Track',
    detilProgress: 'Jadwal survei bersama tim teknis',
    barProgress: 18,
    mandor: 'CV Nusantara Telko',
    picMai: 'Eko Wijaya',
    evSurvei: 'On Going',
    kmlExisting: 'Available',
    dataTeknis: 'Pending',
    boq: 'Draft',
    baSurvei: 'Pending',
    rekonsiliasi: 'Not Started',
    perizinan: 'Initial Check',
    otdr: 'Not Started',
    ut: '',
    bast: '',
    mos: '',
    oa: '',
    tpasPermit: 'N/A',
  },
];

export const DUMMY_BOQ_MASTER: BoqMasterItem[] = [
  {
    designator: 'AC-OF-SM-48C',
    uraian: 'Pengadaan & Penarikan Kabel FO Udara 48 Core Single Mode',
    kategori: 'Kabel FO',
    satuan: 'Meter',
    hargaSatuan: 28500,
  },
  {
    designator: 'AC-OF-SM-24C',
    uraian: 'Pengadaan & Penarikan Kabel FO Tanam 24 Core Single Mode',
    kategori: 'Kabel FO',
    satuan: 'Meter',
    hargaSatuan: 21000,
  },
  {
    designator: 'PU-S7.0-140',
    uraian: 'Pengadaan & Pemasangan Tiang Besi 7 Meter 140 daN',
    kategori: 'Tiang & Aksesoris',
    satuan: 'Batang',
    hargaSatuan: 1450000,
  },
  {
    designator: 'PU-S9.0-200',
    uraian: 'Pengadaan & Pemasangan Tiang Besi 9 Meter 200 daN',
    kategori: 'Tiang & Aksesoris',
    satuan: 'Batang',
    hargaSatuan: 2150000,
  },
  {
    designator: 'SC-OF-SM-48',
    uraian: 'Joint Closure Kapasitas 48 Core + Splicing',
    kategori: 'Splicing & Closure',
    satuan: 'Unit',
    hargaSatuan: 1250000,
  },
  {
    designator: 'DD-HDPE-40/33',
    uraian: 'Pekerjaan Galian & Pemasangan Subduct HDPE 40/33mm',
    kategori: 'Civil Work',
    satuan: 'Meter',
    hargaSatuan: 65000,
  },
  {
    designator: 'ODP-SOLID-16',
    uraian: 'Pengadaan & Pemasangan ODP Solid 16 Core',
    kategori: 'ODP / ODC',
    satuan: 'Unit',
    hargaSatuan: 1850000,
  },
];

const addDays = (dateStr: string, days: number): string => {
  const base = dateStr ? new Date(dateStr) : new Date('2026-09-15');
  if (Number.isNaN(base.getTime())) return '2026-09-15';
  base.setDate(base.getDate() + days);
  return base.toISOString().slice(0, 10);
};

export const createDefaultWbsTasks = (row: LopMbbRow): WbsTaskItem[] => {
  const wo = row.tanggalWo || '2026-09-12';
  const progress = row.barProgress;
  return [
    {
      id: 'wbs-p1',
      parentId: null,
      wbsCode: '1',
      task: 'Survei & DRM',
      weight: 15,
      actualWeight: progress >= 15 ? 15 : 8,
      planStart: wo,
      planEnd: addDays(wo, 10),
      actualStart: wo,
      actualEnd: progress >= 15 ? addDays(wo, 11) : '',
    },
    {
      id: 'wbs-c1-1',
      parentId: 'wbs-p1',
      wbsCode: '1.1',
      task: 'Survei Lapangan',
      weight: 8,
      actualWeight: progress >= 10 ? 8 : 5,
      planStart: wo,
      planEnd: addDays(wo, 5),
      actualStart: wo,
      actualEnd: progress >= 10 ? addDays(wo, 6) : '',
    },
    {
      id: 'wbs-c1-2',
      parentId: 'wbs-p1',
      wbsCode: '1.2',
      task: 'KML & BA Survei',
      weight: 7,
      actualWeight: progress >= 15 ? 7 : 3,
      planStart: addDays(wo, 6),
      planEnd: addDays(wo, 10),
      actualStart: addDays(wo, 7),
      actualEnd: progress >= 15 ? addDays(wo, 11) : '',
    },
    {
      id: 'wbs-p2',
      parentId: null,
      wbsCode: '2',
      task: 'Perizinan & TPAS',
      weight: 15,
      actualWeight: progress >= 35 ? 15 : 5,
      planStart: addDays(wo, 11),
      planEnd: addDays(wo, 22),
      actualStart: addDays(wo, 12),
      actualEnd: progress >= 35 ? addDays(wo, 25) : '',
    },
    {
      id: 'wbs-p3',
      parentId: null,
      wbsCode: '3',
      task: 'Material Delivery (MOS)',
      weight: 15,
      actualWeight: progress >= 50 ? 15 : 0,
      planStart: addDays(wo, 15),
      planEnd: row.mos || addDays(wo, 25),
      actualStart: addDays(wo, 16),
      actualEnd: progress >= 50 ? (row.mos || addDays(wo, 26)) : '',
    },
    {
      id: 'wbs-p4',
      parentId: null,
      wbsCode: '4',
      task: 'Civil Work & Instalasi FO',
      weight: 40,
      actualWeight: progress >= 85 ? 40 : progress >= 70 ? 20 : 0,
      planStart: addDays(wo, 23),
      planEnd: row.target || addDays(wo, 45),
      actualStart: addDays(wo, 24),
      actualEnd: progress >= 85 ? (row.target || addDays(wo, 47)) : '',
    },
    {
      id: 'wbs-c4-1',
      parentId: 'wbs-p4',
      wbsCode: '4.1',
      task: 'Galian & Pemasangan Tiang',
      weight: 20,
      actualWeight: progress >= 70 ? 20 : 0,
      planStart: addDays(wo, 23),
      planEnd: row.targetRfi || addDays(wo, 35),
      actualStart: addDays(wo, 24),
      actualEnd: progress >= 70 ? (row.targetRfi || addDays(wo, 36)) : '',
    },
    {
      id: 'wbs-c4-2',
      parentId: 'wbs-p4',
      wbsCode: '4.2',
      task: 'Penarikan Kabel FO & Splicing',
      weight: 20,
      actualWeight: progress >= 85 ? 20 : 0,
      planStart: addDays(wo, 36),
      planEnd: row.target || addDays(wo, 45),
      actualStart: addDays(wo, 37),
      actualEnd: progress >= 85 ? (row.target || addDays(wo, 47)) : '',
    },
    {
      id: 'wbs-p5',
      parentId: null,
      wbsCode: '5',
      task: 'OTDR, UT & BAST (Closing)',
      weight: 15,
      actualWeight: progress >= 100 ? 15 : 0,
      planStart: addDays(wo, 46),
      planEnd: row.bast || addDays(wo, 58),
      actualStart: progress >= 90 ? addDays(wo, 48) : '',
      actualEnd: progress >= 100 ? (row.bast || addDays(wo, 57)) : '',
    },
  ];
};

export const createDefaultBoqItems = (rowId: string): LopBoqItem[] => {
  if (rowId === 'mbb-1') {
    return [
      {
        id: 'boq-1',
        designator: 'AC-OF-SM-48C',
        uraian: 'Pengadaan & Penarikan Kabel FO Udara 48 Core Single Mode',
        kategori: 'Kabel FO',
        satuan: 'Meter',
        qty: 3250,
        hargaSatuan: 28500,
        keterangan: 'Sesuai hasil survei rute utama',
      },
      {
        id: 'boq-2',
        designator: 'PU-S7.0-140',
        uraian: 'Pengadaan & Pemasangan Tiang Besi 7 Meter 140 daN',
        kategori: 'Tiang & Aksesoris',
        satuan: 'Batang',
        qty: 38,
        hargaSatuan: 1450000,
        keterangan: 'Penambahan tiang baru',
      },
    ];
  }
  return [];
};

export const formatCurrency = (value: number) =>
  value > 0
    ? new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
      }).format(value)
    : '-';

export const formatDateId = (value: string) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const MBB_STORAGE_KEY = 'mai_dummy_mbb_rows_v1';

export const loadMbbRows = (): LopMbbRow[] => {
  if (typeof window === 'undefined') return INITIAL_DUMMY_MBB_DATA;
  try {
    const raw = localStorage.getItem(MBB_STORAGE_KEY);
    if (!raw) return INITIAL_DUMMY_MBB_DATA;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_DUMMY_MBB_DATA;
  } catch {
    return INITIAL_DUMMY_MBB_DATA;
  }
};

export const saveMbbRows = (rows: LopMbbRow[]) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(MBB_STORAGE_KEY, JSON.stringify(rows));
  } catch {
    // Ignore storage quota errors in dummy mode
  }
};
