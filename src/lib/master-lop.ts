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
  | 'tpasPermit'
  | 'milestoneTower'
  | 'kategoriTower'
  | 'rekonsiliasi';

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
  { key: 'milestoneTower', label: 'Milestone Tower', description: 'Status milestone tower' },
  { key: 'kategoriTower', label: 'Kategori Tower', description: 'Kategori / tipe tower' },
  { key: 'rekonsiliasi', label: 'Rekonsiliasi', description: 'Status rekonsiliasi proyek' },
];

export type MasterLopData = Record<MasterLopCategoryKey, string[]>;

export const INITIAL_MASTER_LOP_DATA: MasterLopData = {
  milestone: [
    '0. Drop',
    '1. Penunjukan Subkon',
    '2. Aanwijzing',
    '3. Perizinan',
    '4. Matdel',
    '5. Instalasi',
    '6. RFS',
  ],
  subMilestone: [
    '-',
    '0.1 Overbudget',
    '0.2 Cancel DWS',
    '0.3 Cancel TSEL',
    '0.4 FO Eksisting',
    '0.5 Double Order',
    '0.6 Gagal Izin Desa/Lurah',
    '0.6 Gagal Izin Private Area',
    '0.7 Gagal Izin PU Nas',
    '0.8 Gagal Izin PU Prov',
    '0.9 Gagal Izin PU Kot',
    '0.10 Gagal Izin Pemilik Lahan/Warga',
    '0.11 Gagal Izin LSM',
    '0.12 Unavailable FO',
    '0.13 Material Not Ready',
    '1.1 Penunjukan Subkon',
    '2.1 Penjadwalan Aanwijzing',
    '2.2 Ongoing Aanwijzing',
    '2.3 Pembuatan BoQ Aanwijzing',
    '2.4 Review Hasil Aanwijzing',
    '2.5 Redesign',
    '2.6 Kendala Catuan Butuh QE',
    '2.7 OLT/Mini OLT Penuh',
    '2.8 Site Not Ready',
    '3.1 Desa/Lurah',
    '3.2 LSM',
    '3.3 Private Area',
    '3.4 PU Nas',
    '3.5 PU Prov',
    '3.6 PU Kot',
    '3.7 PU Kab',
    '3.8 Pemilik Lahan',
    '3.9 TP - Pemilik Lahan/Warga',
    '4.1 Pengiriman WH ke Site',
    '4.2 Pengiriman Pabrik ke WH',
    '4.3 Transfer antar Gudang (TAG)',
    '4.4 Material Onsite',
    '4.5 Material Not Ready',
    '4.6 Menunggu Manpower',
    '5.1 Proses Gali/Rojok',
    '5.2 Proses Tanam Tiang/Penarikan Kabel',
    '5.3 Proses Terminasi Catuan/Pemasangan OTB & ONT',
    '6.1 RFS',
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
  milestoneTower: ['SITAC', 'Foundation', 'Erection', 'Ready For Installation', 'OA Done', 'RFI'],
  kategoriTower: ['Greenfield 42m', 'Greenfield 36m', 'Monopole 30m', 'Rooftop 18m', 'Camouflage'],
  rekonsiliasi: ['Not Started', 'In Progress', 'Review', 'Done'],
};

const STORAGE_KEY = 'mai_master_lop_data_v4';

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

export const getSubMilestoneOptions = (
  milestone: string,
  allSubMilestones: string[]
): string[] => {
  const match = (milestone || '').match(/^(\d+)\./);
  if (!match) return allSubMilestones;
  const prefix = `${match[1]}.`;
  const filtered = allSubMilestones.filter((o) => o === '-' || o.startsWith(prefix));
  return filtered.length > 0 ? filtered : allSubMilestones;
};

export const saveMasterLop = (data: MasterLopData) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors
  }
};
