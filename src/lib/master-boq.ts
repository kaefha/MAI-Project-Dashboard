import { FORMAT_DESIGNATOR_LIST } from './designator-list';

export interface KhsVersion {
  id: string;
  name: string;
}

export interface KhsPrice {
  material: number;
  jasa: number;
}

export interface DesignatorMaterialComponent {
  id: string;
  materialName: string;
  unit: string;
  qtyPerDesignator: number;
  unitPrice: number;
}

export interface BoqMasterItem {
  designator: string;
  satuan: string;
  uraian: string;
  prices: Record<string, KhsPrice>;
  materials: DesignatorMaterialComponent[];
}

export interface MasterBoqConfig {
  khsVersions: KhsVersion[];
  items: BoqMasterItem[];
}

export const DEFAULT_KHS_VERSIONS: KhsVersion[] = [
  { id: 'khs-a', name: 'KHS A' },
  { id: 'khs-b', name: 'KHS B' },
  { id: 'khs-c', name: 'KHS C' },
];

export const createInitialMasterBoqConfig = (): MasterBoqConfig => ({
  khsVersions: DEFAULT_KHS_VERSIONS,
  items: FORMAT_DESIGNATOR_LIST.map((seed) => ({
    designator: seed.designator,
    satuan: seed.satuan,
    uraian: '',
    prices: {
      'khs-a': { material: 0, jasa: 0 },
      'khs-b': { material: 0, jasa: 0 },
      'khs-c': { material: 0, jasa: 0 },
    },
    materials: [],
  })),
});

const BOQ_MASTER_STORAGE_KEY = 'mai_master_boq_v2';

export const loadMasterBoqConfig = (): MasterBoqConfig => {
  if (typeof window === 'undefined') return createInitialMasterBoqConfig();
  try {
    const raw = localStorage.getItem(BOQ_MASTER_STORAGE_KEY);
    if (!raw) return createInitialMasterBoqConfig();
    const parsed = JSON.parse(raw) as MasterBoqConfig;
    if (!parsed?.items?.length || !parsed?.khsVersions?.length) {
      return createInitialMasterBoqConfig();
    }
    return parsed;
  } catch {
    return createInitialMasterBoqConfig();
  }
};

export const saveMasterBoqConfig = (config: MasterBoqConfig) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(BOQ_MASTER_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
};

export const calcDesignatorMaterialCost = (item: BoqMasterItem): number =>
  (item.materials || []).reduce(
    (sum, m) => sum + (Number(m.qtyPerDesignator) || 0) * (Number(m.unitPrice) || 0),
    0
  );
