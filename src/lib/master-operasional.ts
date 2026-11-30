export type MasterOperasionalKey =
  | 'materialCategory'
  | 'materialUnit'
  | 'warehouseType'
  | 'courierFleet'
  | 'movementReason'
  | 'prPriority'
  | 'reportType';

export interface MasterOperasionalMeta {
  key: MasterOperasionalKey;
  label: string;
  description: string;
}

export const MASTER_OPERASIONAL_CATEGORIES: MasterOperasionalMeta[] = [
  {
    key: 'materialCategory',
    label: 'Kategori Material',
    description: 'Kategori barang pada Inventory Catalog & Master Materials',
  },
  {
    key: 'materialUnit',
    label: 'Satuan / Unit',
    description: 'Satuan hitung material (Meter, PCS, Roll, Unit, Set)',
  },
  {
    key: 'warehouseType',
    label: 'Tipe Warehouse / Branch',
    description: 'Klasifikasi gudang (Main Hub, Regional Warehouse, Site Transit)',
  },
  {
    key: 'courierFleet',
    label: 'Kurir & Armada Logistik',
    description: 'Daftar ekspedisi / armada pengiriman untuk modul Logistics',
  },
  {
    key: 'movementReason',
    label: 'Alasan Mutasi / Issue',
    description: 'Kategori keperluan keluar-masuk & transfer material gudang',
  },
  {
    key: 'prPriority',
    label: 'Prioritas PR / PO',
    description: 'Tingkat urgensi Purchase Request & Purchase Order',
  },
  {
    key: 'reportType',
    label: 'Jenis Laporan',
    description: 'Kategori template laporan di halaman Reports',
  },
];

export type MasterOperasionalData = Record<MasterOperasionalKey, string[]>;

export const INITIAL_MASTER_OPERASIONAL_DATA: MasterOperasionalData = {
  materialCategory: [
    'Kabel Fiber Optik',
    'Tiang & Aksesoris',
    'ODP / ODC / Closure',
    'Subduct / HDPE',
    'Alat Kerja & K3',
  ],
  materialUnit: ['Meter', 'PCS', 'Roll', 'Unit', 'Batang', 'Set', 'Box'],
  warehouseType: ['Main Warehouse', 'Regional Hub', 'Branch Warehouse', 'Site Transit'],
  courierFleet: ['Armada Internal MAI', 'JNE Trucking', 'Sicepat Cargo', 'Lalamove', 'Vendor Delivery'],
  movementReason: [
    'Penerimaan PO',
    'Pengeluaran RFC / LOP',
    'Transfer Antar Gudang',
    'Retur Material',
    'Stock Opname Adjustment',
  ],
  prPriority: ['Normal', 'High', 'Urgent'],
  reportType: [
    'Ringkasan Stok Gudang',
    'Laporan Mutasi Keluar-Masuk',
    'Laporan Procurement & PO',
    'Laporan Progress & BOQ LOP',
  ],
};

const STORAGE_KEY = 'mai_master_operasional_v1';

export const loadMasterOperasional = (): MasterOperasionalData => {
  if (typeof window === 'undefined') return INITIAL_MASTER_OPERASIONAL_DATA;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_MASTER_OPERASIONAL_DATA;
    const parsed = JSON.parse(raw);
    return { ...INITIAL_MASTER_OPERASIONAL_DATA, ...parsed };
  } catch {
    return INITIAL_MASTER_OPERASIONAL_DATA;
  }
};

export const saveMasterOperasional = (data: MasterOperasionalData) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors
  }
};
