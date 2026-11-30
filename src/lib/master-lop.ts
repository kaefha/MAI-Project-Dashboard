export type MasterLopCategoryKey =
  | 'milestone'
  | 'subMilestone'
  | 'region'
  | 'district'
  | 'sto'
  | 'tematik'
  | 'batch'
  | 'mandor'
  | 'picMai'
  | 'rfs'
  | 'evSurvei'
  | 'kmlExisting'
  | 'dataTeknis'
  | 'boq'
  | 'baSurvei'
  | 'perizinan'
  | 'otdr'
  | 'tpasPermit';

export interface MasterLopCategoryMeta {
  key: MasterLopCategoryKey;
  label: string;
  description: string;
}

export const MASTER_LOP_CATEGORIES: MasterLopCategoryMeta[] = [
  { key: 'milestone', label: 'Milestone', description: 'Daftar tahapan utama proyek LOP' },
  { key: 'subMilestone', label: 'Sub Milestone', description: 'Daftar detail sub-tahapan proyek' },
  { key: 'region', label: 'Region', description: 'Daftar area regional' },
  { key: 'district', label: 'District', description: 'Daftar area district / kota' },
  { key: 'sto', label: 'STO', description: 'Daftar kode Sentral Telepon Otomat' },
  { key: 'tematik', label: 'Tematik', description: 'Kategori tematik pekerjaan LOP' },
  { key: 'batch', label: 'Batch', description: 'Pengelompokan batch proyek' },
  { key: 'mandor', label: 'Mandor', description: 'Daftar mitra / mandor pelaksana' },
  { key: 'picMai', label: 'PIC MAI', description: 'Daftar PIC MAI penanggung jawab' },
  { key: 'rfs', label: 'RFS', description: 'Status kesiapan RFS' },
  { key: 'evSurvei', label: 'Evidence Survei', description: 'Status kelengkapan evidence survei' },
  { key: 'kmlExisting', label: 'KML Existing', description: 'Status file KML existing' },
  { key: 'dataTeknis', label: 'Data Teknis', description: 'Status verifikasi data teknis' },
  { key: 'boq', label: 'BOQ', description: 'Status dokumen Bill of Quantity' },
  { key: 'baSurvei', label: 'BA Survei', description: 'Status Berita Acara Survei' },
  { key: 'perizinan', label: 'Perizinan', description: 'Status perizinan lapangan' },
  { key: 'otdr', label: 'OTDR', description: 'Status pengujian OTDR' },
  { key: 'tpasPermit', label: 'TPAS/Permit', description: 'Status TPAS / Permit' },
];

export type MasterLopData = Record<MasterLopCategoryKey, string[]>;

export const INITIAL_MASTER_LOP_DATA: MasterLopData = {
  milestone: ['Survey', 'DRM', 'Material Delivery', 'Implementation', 'Closing'],
  subMilestone: [
    'Aanwijzing & Survei Lapangan',
    'Finalisasi BOQ & KML',
    'Waiting MOS Gudang',
    'Penarikan Kabel FO',
    'BAST & Rekonsiliasi',
  ],
  region: ['Regional 1', 'Regional 2', 'Regional 3', 'Regional 4', 'Regional 5', 'Regional 6', 'Regional 7'],
  district: ['Medan', 'Pekanbaru', 'Bekasi', 'Bandung', 'Sidoarjo', 'Jakarta', 'Surabaya'],
  sto: ['MDN', 'PKU', 'BKS', 'CMI', 'SDA', 'JKT', 'SBY'],
  tematik: ['B2S Macro', 'Colo TP', 'Capacity Upgrade', 'New Site MBB'],
  batch: ['Batch 1', 'Batch 2', 'Batch 3', 'Batch 4'],
  mandor: [
    'CV Karya Mandiri',
    'PT Sinar Fiber',
    'CV Jaya Konstruksi',
    'PT Mitra Jaringan',
    'CV Nusantara Telko',
  ],
  picMai: ['Andi Pratama', 'Budi Santoso', 'Citra Dewi', 'Dedi Kurniawan', 'Eko Wijaya'],
  rfs: ['On Track', 'At Risk', 'RFS Done', 'Delayed'],
  evSurvei: ['On Going', 'Lengkap', 'Belum Lengkap', 'Revisi'],
  kmlExisting: ['Available', 'Revisi', 'Not Available'],
  dataTeknis: ['Pending', 'Draft', 'Verified', 'Revisi'],
  boq: ['Draft', 'Review', 'Approved', 'Revisi'],
  baSurvei: ['Pending', 'Draft', 'Signed'],
  perizinan: ['Initial Check', 'Proses Pemda', 'Submit Jasa Marga', 'Clear'],
  otdr: ['Not Started', 'Pending', 'Pass', 'Fail / Need Re-splice'],
  tpasPermit: ['Approved', 'In Progress', 'Pending', 'Need Revision', 'N/A'],
};

const STORAGE_KEY = 'mai_master_lop_data_v1';

export const loadMasterLop = (): MasterLopData => {
  if (typeof window === 'undefined') return INITIAL_MASTER_LOP_DATA;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_MASTER_LOP_DATA;
    const parsed = JSON.parse(raw);
    return { ...INITIAL_MASTER_LOP_DATA, ...parsed };
  } catch {
    return INITIAL_MASTER_LOP_DATA;
  }
};

export const saveMasterLop = (data: MasterLopData) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors
  }
};
