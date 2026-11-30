'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Pin,
  Search,
  RotateCcw,
  FolderKanban,
  MoreVertical,
  Pencil,
  History,
  Trash2,
  Eye,
  Plus,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Filter,
  Columns3,
  GripVertical,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  ChangeLogEntry,
  ColumnDef,
  INITIAL_DUMMY_MBB_DATA,
  LopMbbRow,
  MBB_COLUMNS as COLUMNS,
  ProgressDetailData,
  formatCurrency,
  formatDateId,
  loadMbbRows,
  saveMbbRows,
} from '@/lib/dummy-mbb';
import {
  INITIAL_MASTER_LOP_DATA,
  MasterLopCategoryKey,
  MasterLopData,
  getSubMilestoneOptions,
  loadMasterLop,
} from '@/lib/master-lop';

const DROPDOWN_FIELD_MAP: Partial<Record<keyof LopMbbRow, MasterLopCategoryKey>> = {
  milestone: 'milestone',
  subMilestone: 'subMilestone',
  region: 'region',
  district: 'district',
  sto: 'sto',
  tematik: 'tematik',
  batch: 'batch',
  mandor: 'mandor',
  picMai: 'picMai',
  otdr: 'otdr',
  perizinan: 'perizinan',
  baSurvei: 'baSurvei',
  boq: 'boq',
  dataTeknis: 'dataTeknis',
  kmlExisting: 'kmlExisting',
  rfs: 'rfs',
  evSurvei: 'evSurvei',
  tpasPermit: 'tpasPermit',
  milestoneTower: 'milestoneTower',
  kategoriTower: 'kategoriTower',
  rekonsiliasi: 'rekonsiliasi',
};

const DEFAULT_FROZEN_KEYS: Array<keyof LopMbbRow> = ['lop', 'region'];

const DATE_KEYS = new Set<keyof LopMbbRow>([
  'tanggalWo',
  'targetRfi',
  'target',
  'ut',
  'bast',
  'mos',
  'oa',
]);

const NUMBER_KEYS = new Set<keyof LopMbbRow>([
  'nilaiAwal',
  'nilaiSurvei',
  'nilaiPrelim',
  'jarakAwal',
  'barProgress',
]);

const DEFAULT_COLUMN_ORDER: Array<keyof LopMbbRow> = COLUMNS.map((c) => c.key);
const COLUMN_PREFS_STORAGE_KEY = 'mai_mbb_column_prefs_v1';

export default function FoListMbbPage() {
  const [rows, setRows] = useState<LopMbbRow[]>(INITIAL_DUMMY_MBB_DATA);
  const [masterLop, setMasterLop] = useState<MasterLopData>(INITIAL_MASTER_LOP_DATA);
  const [columnOrder, setColumnOrder] = useState<Array<keyof LopMbbRow>>(DEFAULT_COLUMN_ORDER);
  const [hiddenKeys, setHiddenKeys] = useState<Array<keyof LopMbbRow>>([]);
  const [frozenKeys, setFrozenKeys] = useState<Array<keyof LopMbbRow>>(DEFAULT_FROZEN_KEYS);
  const [showEditColumns, setShowEditColumns] = useState(false);
  const [columnSearch, setColumnSearch] = useState('');
  const [draggedColKey, setDraggedColKey] = useState<keyof LopMbbRow | null>(null);

  useEffect(() => {
    setRows(loadMbbRows());
    setMasterLop(loadMasterLop());
    try {
      const raw = localStorage.getItem(COLUMN_PREFS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.columnOrder) && parsed.columnOrder.length > 0) {
          const validSet = new Set(DEFAULT_COLUMN_ORDER);
          const cleaned = parsed.columnOrder.filter((k: keyof LopMbbRow) => validSet.has(k));
          const missing = DEFAULT_COLUMN_ORDER.filter((k) => !cleaned.includes(k));
          setColumnOrder([...cleaned, ...missing]);
        }
        if (Array.isArray(parsed.hiddenKeys)) setHiddenKeys(parsed.hiddenKeys);
        if (Array.isArray(parsed.frozenKeys)) setFrozenKeys(parsed.frozenKeys);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        COLUMN_PREFS_STORAGE_KEY,
        JSON.stringify({ columnOrder, hiddenKeys, frozenKeys })
      );
    } catch {
      // Ignore storage errors
    }
  }, [columnOrder, hiddenKeys, frozenKeys]);

  const updateRows = (updater: (prev: LopMbbRow[]) => LopMbbRow[]) => {
    setRows((prev) => {
      const next = updater(prev);
      saveMbbRows(next);
      return next;
    });
  };
  const [search, setSearch] = useState('');
  const [regionFilter, setRegionFilter] = useState<string>('ALL');

  // Inline cell editing state
  const [editingCell, setEditingCell] = useState<{
    rowId: string;
    key: keyof LopMbbRow;
  } | null>(null);
  const [cellDraft, setCellDraft] = useState<string>('');

  // Full row edit / add dialog state
  const [editModalRow, setEditModalRow] = useState<LopMbbRow | null>(null);
  const [isAddMode, setIsAddMode] = useState(false);

  // Per-column filter & sort state (Row 1)
  const [columnFilters, setColumnFilters] = useState<Partial<Record<keyof LopMbbRow, string>>>({});
  const [sortConfig, setSortConfig] = useState<{
    key: keyof LopMbbRow;
    direction: 'asc' | 'desc';
  } | null>(null);

  // Change log state & dialog
  const [changeLogs, setChangeLogs] = useState<ChangeLogEntry[]>([]);
  const [logModalRow, setLogModalRow] = useState<LopMbbRow | null>(null);

  // Detil Progress modal state
  const [progressModalRow, setProgressModalRow] = useState<LopMbbRow | null>(null);
  const [progressDraft, setProgressDraft] = useState<
    ProgressDetailData & { detilProgress: string }
  >({
    galianPlan: null,
    galianReal: null,
    kabelPlan: null,
    kabelReal: null,
    tiangPlan: null,
    tiangReal: null,
    targetAanwijzing: '',
    permitSite: '-',
    detilProgress: '',
  });

  const regions = useMemo(
    () => Array.from(new Set(rows.map((r) => r.region))),
    [rows]
  );

  const hasActiveFiltersOrSort = useMemo(
    () =>
      search.trim() !== '' ||
      regionFilter !== 'ALL' ||
      Boolean(sortConfig) ||
      Object.values(columnFilters).some((v) => Boolean(v && v.trim() !== '')),
    [search, regionFilter, sortConfig, columnFilters]
  );

  const handleResetAllFilters = () => {
    setSearch('');
    setRegionFilter('ALL');
    setColumnFilters({});
    setSortConfig(null);
  };

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = rows.filter((row) => {
      if (regionFilter !== 'ALL' && row.region !== regionFilter) return false;

      for (const [key, filterVal] of Object.entries(columnFilters)) {
        const term = (filterVal || '').trim().toLowerCase();
        if (!term) continue;
        const cellVal = String(row[key as keyof LopMbbRow] ?? '').toLowerCase();
        if (!cellVal.includes(term)) return false;
      }

      if (!q) return true;
      return (
        row.lop.toLowerCase().includes(q) ||
        row.region.toLowerCase().includes(q) ||
        row.district.toLowerCase().includes(q) ||
        row.sto.toLowerCase().includes(q) ||
        row.mandor.toLowerCase().includes(q) ||
        row.picMai.toLowerCase().includes(q)
      );
    });

    if (!sortConfig) return filtered;

    const { key, direction } = sortConfig;
    const mult = direction === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const va = a[key];
      const vb = b[key];
      if (NUMBER_KEYS.has(key)) {
        return ((Number(va) || 0) - (Number(vb) || 0)) * mult;
      }
      return String(va ?? '').localeCompare(String(vb ?? ''), 'id-ID') * mult;
    });
  }, [rows, search, regionFilter, columnFilters, sortConfig]);

  const orderedAllColumns = useMemo(() => {
    const colMap = new Map(COLUMNS.map((c) => [c.key, c]));
    return columnOrder.map((k) => colMap.get(k)!).filter(Boolean);
  }, [columnOrder]);

  const orderedColumns = useMemo(() => {
    const visible = orderedAllColumns.filter((c) => !hiddenKeys.includes(c.key));
    const frozen = visible.filter((c) => frozenKeys.includes(c.key));
    const unfrozen = visible.filter((c) => !frozenKeys.includes(c.key));
    return [...frozen, ...unfrozen];
  }, [orderedAllColumns, hiddenKeys, frozenKeys]);

  const moveColumn = (key: keyof LopMbbRow, dir: -1 | 1) => {
    setColumnOrder((prev) => {
      const idx = prev.indexOf(key);
      if (idx < 0) return prev;
      const targetIdx = idx + dir;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const copy = [...prev];
      [copy[idx], copy[targetIdx]] = [copy[targetIdx], copy[idx]];
      return copy;
    });
  };

  const reorderByDrop = (fromKey: keyof LopMbbRow, toKey: keyof LopMbbRow) => {
    if (fromKey === toKey) return;
    setColumnOrder((prev) => {
      const fromIdx = prev.indexOf(fromKey);
      const toIdx = prev.indexOf(toKey);
      if (fromIdx < 0 || toIdx < 0) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, moved);
      return copy;
    });
  };

  const toggleVisibleColumn = (key: keyof LopMbbRow) => {
    setHiddenKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const resetColumnsDefault = () => {
    setColumnOrder(DEFAULT_COLUMN_ORDER);
    setHiddenKeys([]);
    setFrozenKeys(DEFAULT_FROZEN_KEYS);
  };

  const stickyOffsets = useMemo(() => {
    const map: Partial<Record<keyof LopMbbRow, number>> = {};
    let currentLeft = 0;
    for (const col of orderedColumns) {
      if (frozenKeys.includes(col.key)) {
        map[col.key] = currentLeft;
        currentLeft += col.width;
      }
    }
    return map;
  }, [orderedColumns, frozenKeys]);

  const lastFrozenKey = useMemo(() => {
    const frozenInOrder = orderedColumns.filter((c) => frozenKeys.includes(c.key));
    return frozenInOrder.length > 0 ? frozenInOrder[frozenInOrder.length - 1].key : null;
  }, [orderedColumns, frozenKeys]);

  const toggleFreeze = (key: keyof LopMbbRow) => {
    setFrozenKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const recordChanges = (oldRow: LopMbbRow, newRow: LopMbbRow) => {
    const now = new Date().toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    const entries: ChangeLogEntry[] = [];
    for (const col of COLUMNS) {
      const prevVal = String(oldRow[col.key] ?? '');
      const nextVal = String(newRow[col.key] ?? '');
      if (prevVal !== nextVal) {
        entries.push({
          id: `${oldRow.id}-${col.key}-${Date.now()}-${Math.random()}`,
          rowId: oldRow.id,
          fieldLabel: col.label,
          oldValue: prevVal || '-',
          newValue: nextVal || '-',
          changedAt: now,
        });
      }
    }
    if (entries.length > 0) {
      setChangeLogs((prev) => [...entries, ...prev]);
    }
  };

  const handleDropdownChange = (rowId: string, key: keyof LopMbbRow, value: string) => {
    updateRows((prev) =>
      prev.map((row) => {
        if (row.id !== rowId) return row;
        const updated = { ...row, [key]: value } as LopMbbRow;
        if (key === 'milestone') {
          const validSubs = getSubMilestoneOptions(value, masterLop.subMilestone || []);
          if (!validSubs.includes(updated.subMilestone)) {
            updated.subMilestone = validSubs[0] || '-';
          }
        }
        recordChanges(row, updated);
        return updated;
      })
    );
  };

  const openProgressModal = (row: LopMbbRow) => {
    const existing = row.progressDetail;
    const todayShort = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
    });
    const prevNotes = (row.detilProgress || '').trim();
    const prefilledNotes = prevNotes
      ? prevNotes.includes(todayShort)
        ? prevNotes
        : `${prevNotes}\n(${todayShort}) `
      : `(${todayShort}) `;
    setProgressModalRow(row);
    setProgressDraft({
      galianPlan: existing?.galianPlan ?? null,
      galianReal: existing?.galianReal ?? null,
      kabelPlan: existing?.kabelPlan ?? null,
      kabelReal: existing?.kabelReal ?? null,
      tiangPlan: existing?.tiangPlan ?? null,
      tiangReal: existing?.tiangReal ?? null,
      targetAanwijzing: existing?.targetAanwijzing || '',
      permitSite: existing?.permitSite || row.perizinan || '-',
      detilProgress: prefilledNotes,
    });
  };

  const handleSaveProgressModal = () => {
    if (!progressModalRow) return;
    const metrics = [
      { plan: progressDraft.galianPlan, real: progressDraft.galianReal },
      { plan: progressDraft.kabelPlan, real: progressDraft.kabelReal },
      { plan: progressDraft.tiangPlan, real: progressDraft.tiangReal },
    ].filter((m) => m.plan && m.plan > 0);

    const computedPct =
      metrics.length > 0
        ? Math.round(
            metrics.reduce(
              (sum, m) => sum + Math.min(100, ((m.real || 0) / (m.plan || 1)) * 100),
              0
            ) / metrics.length
          )
        : progressModalRow.barProgress;

    const { detilProgress, ...detailOnly } = progressDraft;
    updateRows((prev) =>
      prev.map((r) => {
        if (r.id !== progressModalRow.id) return r;
        const updated: LopMbbRow = {
          ...r,
          detilProgress: detilProgress.trim(),
          progressDetail: detailOnly,
          barProgress: computedPct,
        };
        recordChanges(r, updated);
        return updated;
      })
    );
    setProgressModalRow(null);
  };

  const startCellEdit = (row: LopMbbRow, key: keyof LopMbbRow) => {
    if (DROPDOWN_FIELD_MAP[key]) return;
    if (key === 'detilProgress' || key === 'barProgress') {
      openProgressModal(row);
      return;
    }
    setEditingCell({ rowId: row.id, key });
    setCellDraft(String(row[key] ?? ''));
  };

  const commitCellEdit = () => {
    if (!editingCell) return;
    const { rowId, key } = editingCell;
    updateRows((prev) =>
      prev.map((row) => {
        if (row.id !== rowId) return row;
        let parsed: string | number = cellDraft;
        if (NUMBER_KEYS.has(key)) {
          const num = Number(cellDraft);
          parsed = Number.isNaN(num)
            ? 0
            : key === 'barProgress'
            ? Math.max(0, Math.min(100, num))
            : Math.max(0, num);
        }
        const updated = { ...row, [key]: parsed } as LopMbbRow;
        recordChanges(row, updated);
        return updated;
      })
    );
    setEditingCell(null);
  };

  const openAddLopModal = () => {
    setIsAddMode(true);
    setEditModalRow({
      id: `mbb-${Date.now()}`,
      lop: '',
      region: masterLop.region[0] || 'Regional 1',
      district: masterLop.district[0] || '',
      sto: masterLop.sto[0] || '',
      tematik: masterLop.tematik[0] || '',
      batch: masterLop.batch[0] || '',
      tanggalWo: new Date().toISOString().slice(0, 10),
      nilaiAwal: 0,
      jarakAwal: 0,
      catuanAwal: '',
      nilaiSurvei: 0,
      nilaiPrelim: 0,
      milestoneTower: '',
      kategoriTower: '',
      targetRfi: '',
      milestone: masterLop.milestone[0] || 'Survey',
      subMilestone: masterLop.subMilestone[0] || '',
      kendala: '-',
      target: '',
      rfs: masterLop.rfs[0] || 'On Track',
      detilProgress: '',
      barProgress: 0,
      mandor: masterLop.mandor[0] || '',
      picMai: masterLop.picMai[0] || '',
      evSurvei: masterLop.evSurvei[0] || 'On Going',
      kmlExisting: masterLop.kmlExisting[0] || 'Available',
      dataTeknis: masterLop.dataTeknis[0] || 'Pending',
      boq: masterLop.boq[0] || 'Draft',
      baSurvei: masterLop.baSurvei[0] || 'Pending',
      rekonsiliasi: 'Not Started',
      perizinan: masterLop.perizinan[0] || 'Initial Check',
      otdr: masterLop.otdr[0] || 'Not Started',
      ut: '',
      bast: '',
      mos: '',
      oa: '',
      tpasPermit: (masterLop.tpasPermit[0] as any) || 'Pending',
    });
  };

  const handleSaveModalRow = () => {
    if (!editModalRow) return;
    if (isAddMode) {
      if (!editModalRow.lop.trim()) return;
      updateRows((prev) => [editModalRow, ...prev]);
      setIsAddMode(false);
      setEditModalRow(null);
      return;
    }
    updateRows((prev) =>
      prev.map((row) => {
        if (row.id !== editModalRow.id) return row;
        recordChanges(row, editModalRow);
        return editModalRow;
      })
    );
    setEditModalRow(null);
  };

  const toggleSort = (key: keyof LopMbbRow) => {
    setSortConfig((prev) => {
      if (!prev || prev.key !== key) return { key, direction: 'asc' };
      if (prev.direction === 'asc') return { key, direction: 'desc' };
      return null;
    });
  };

  const handleDeleteRow = (rowId: string) => {
    updateRows((prev) => prev.filter((r) => r.id !== rowId));
  };

  const renderCell = (row: LopMbbRow, col: ColumnDef) => {
    const val = row[col.key];
    const isEditing =
      editingCell?.rowId === row.id && editingCell?.key === col.key;

    if (isEditing) {
      const inputType = DATE_KEYS.has(col.key)
        ? 'date'
        : NUMBER_KEYS.has(col.key)
        ? 'number'
        : 'text';
      return (
        <Input
          autoFocus
          type={inputType}
          value={cellDraft}
          onChange={(e) => setCellDraft(e.target.value)}
          onBlur={commitCellEdit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commitCellEdit();
            if (e.key === 'Escape') setEditingCell(null);
          }}
          className="h-7 w-full min-w-0 px-2 text-[10pt] font-sans bg-background"
        />
      );
    }

    const dropdownCat = DROPDOWN_FIELD_MAP[col.key];
    if (dropdownCat) {
      const currentVal = String(val || '');
      const rawOptions = masterLop[dropdownCat] || [];
      const baseOptions =
        col.key === 'subMilestone'
          ? getSubMilestoneOptions(row.milestone, rawOptions)
          : rawOptions;
      const options =
        currentVal && !baseOptions.includes(currentVal)
          ? [currentVal, ...baseOptions]
          : baseOptions;
      return (
        <Select
          value={currentVal}
          onValueChange={(v) => v && handleDropdownChange(row.id, col.key, v)}
        >
          <SelectTrigger size="sm" className="h-6 py-0 px-2 w-full min-w-0 text-[10pt] rounded-md">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {options.map((opt) => (
              <SelectItem key={opt} value={opt} className="text-[10pt]">
                {opt}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    }

    switch (col.key) {
      case 'lop':
        return (
          <Link
            href={`/fo-list/mbb/${row.id}`}
            onClick={(e) => e.stopPropagation()}
            className="block truncate text-[10pt] font-semibold text-primary hover:underline"
            title={String(val)}
          >
            {String(val)}
          </Link>
        );
      case 'nilaiAwal':
      case 'nilaiSurvei':
      case 'nilaiPrelim':
        return <span className="text-[10pt] block truncate">{formatCurrency(Number(val))}</span>;
      case 'jarakAwal':
        return <span className="text-[10pt] block truncate">{Number(val).toLocaleString('id-ID')} m</span>;
      case 'tanggalWo':
      case 'targetRfi':
      case 'target':
      case 'ut':
      case 'bast':
      case 'mos':
      case 'oa':
        return <span className="text-[10pt] whitespace-nowrap block truncate">{formatDateId(String(val))}</span>;
      case 'barProgress': {
        const pd = row.progressDetail;
        const items = [
          { label: 'Galian', plan: pd?.galianPlan, real: pd?.galianReal },
          { label: 'Kabel', plan: pd?.kabelPlan, real: pd?.kabelReal },
          { label: 'Tiang', plan: pd?.tiangPlan, real: pd?.tiangReal },
        ].filter((it) => (it.plan ?? 0) > 0 || (it.real ?? 0) > 0);

        if (items.length > 0) {
          return (
            <div className="space-y-1 py-0.5 w-full">
              {items.map((it) => {
                const plan = it.plan || 0;
                const real = it.real || 0;
                const pct = plan > 0 ? Math.min(100, Math.round((real / plan) * 100)) : 0;
                return (
                  <div key={it.label} className="space-y-0.5">
                    <div className="flex items-center justify-between text-[8.5pt] leading-tight">
                      <span className="font-medium text-muted-foreground">{it.label}</span>
                      <span className="font-medium">
                        {real.toLocaleString('id-ID')}/{plan.toLocaleString('id-ID')} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all',
                          pct >= 80 ? 'bg-emerald-500' : pct >= 40 ? 'bg-amber-500' : 'bg-rose-500'
                        )}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          );
        }

        const pct = Number(val);
        return (
          <div className="flex items-center gap-2 w-full">
            <div className="h-2 flex-1 rounded-full bg-muted overflow-hidden">
              <div
                className={cn(
                  'h-full rounded-full transition-all',
                  pct >= 80 ? 'bg-emerald-500' : pct >= 40 ? 'bg-amber-500' : 'bg-rose-500'
                )}
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="text-[10pt] font-medium w-10 text-right shrink-0">{pct}%</span>
          </div>
        );
      }
      default:
        if (col.key === 'kendala' || col.key === 'detilProgress') {
          return (
            <span
              className="text-[10pt] whitespace-normal break-words line-clamp-3 leading-snug block"
              title={String(val || '-')}
            >
              {String(val || '-')}
            </span>
          );
        }
        return (
          <span className="text-[10pt] block truncate" title={String(val || '-')}>
            {String(val || '-')}
          </span>
        );
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <FolderKanban className="w-6 h-6 text-primary" />
            FO List — MBB
          </h1>
          <p className="text-[10pt] text-muted-foreground">
            Data dummy LOP MBB (37 kolom) dengan fitur freeze kolom yang dapat disesuaikan.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-[10pt]">
            {filteredRows.length} LOP
          </Badge>
          <Badge variant="secondary" className="text-[10pt]">
            {frozenKeys.length} Kolom Di-freeze
          </Badge>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <h2 className="text-base font-semibold">Tabel Master LOP MBB</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-muted-foreground absolute left-2.5 top-2.5" />
              <Input
                placeholder="Cari LOP, STO, Mandor, PIC..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 h-9 text-[10pt]"
              />
            </div>

            <Select value={regionFilter} onValueChange={(v) => setRegionFilter(v || 'ALL')}>
              <SelectTrigger className="h-9 w-[150px] text-[10pt]">
                <SelectValue placeholder="Semua Region" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL" className="text-[10pt]">Semua Region</SelectItem>
                {regions.map((reg) => (
                  <SelectItem key={reg} value={reg} className="text-[10pt]">
                    {reg}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              variant="outline"
              size="sm"
              className="h-9 text-[10pt] gap-1.5"
              disabled={!hasActiveFiltersOrSort}
              onClick={handleResetAllFilters}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Filter
            </Button>

            <Button size="sm" className="h-9 text-[10pt] gap-1.5" onClick={openAddLopModal}>
              <Plus className="w-3.5 h-3.5" />
              Tambah LOP
            </Button>

            <Button
              variant="outline"
              size="sm"
              className="h-9 text-[10pt] gap-1.5"
              onClick={() => setShowEditColumns(true)}
            >
              <Columns3 className="w-3.5 h-3.5" />
              Edit Kolom ({orderedColumns.length}/{COLUMNS.length})
            </Button>
          </div>
        </div>

        <Table containerClassName="max-h-[70vh] overflow-auto" className="font-sans text-[10pt] table-fixed">
          <TableHeader>
            <TableRow className="bg-muted/60 hover:bg-muted/60">
              {orderedColumns.map((col) => {
                const isFrozen = frozenKeys.includes(col.key);
                const isLastFrozen = col.key === lastFrozenKey;
                const left = stickyOffsets[col.key];
                const isSorted = sortConfig?.key === col.key ? sortConfig.direction : null;
                const activeFilterVal = columnFilters[col.key] || '';
                const uniqueValues = Array.from(
                  new Set(rows.map((r) => String(r[col.key] ?? '')).filter(Boolean))
                ).slice(0, 20);
                return (
                  <TableHead
                    key={col.key}
                    style={{
                      minWidth: col.width,
                      width: col.width,
                      maxWidth: col.width,
                      left: isFrozen ? left : undefined,
                    }}
                    className={cn(
                      'sticky top-0 text-[10pt] font-semibold font-sans whitespace-nowrap overflow-hidden px-2',
                      isFrozen ? 'z-30 bg-white' : 'z-20 bg-muted',
                      isLastFrozen && 'border-r-2 border-r-border shadow-[2px_0_6px_-2px_rgba(0,0,0,0.1)]',
                      col.align === 'right' && 'text-right'
                    )}
                  >
                    <div className={cn('flex items-center gap-1', col.align === 'right' ? 'justify-end' : 'justify-between')}>
                      <div className={cn('flex items-center gap-1 min-w-0', col.align === 'right' && 'justify-end')}>
                        {isFrozen && <Pin className="w-3 h-3 text-primary shrink-0" />}
                        <span className="truncate">{col.label}</span>
                      </div>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleSort(col.key)}
                          className="p-0.5 rounded hover:bg-muted-foreground/15 transition-colors"
                          title={`Urutkan ${col.label}`}
                        >
                          {isSorted === 'asc' ? (
                            <ArrowUp className="w-3 h-3 text-primary" />
                          ) : isSorted === 'desc' ? (
                            <ArrowDown className="w-3 h-3 text-primary" />
                          ) : (
                            <ArrowUpDown className="w-3 h-3 opacity-40" />
                          )}
                        </button>

                        <Popover>
                          <PopoverTrigger
                            render={
                              <button
                                type="button"
                                aria-label={`Filter ${col.label}`}
                                className={cn(
                                  'p-0.5 rounded hover:bg-muted-foreground/15',
                                  activeFilterVal ? 'text-primary' : 'text-muted-foreground/60'
                                )}
                              />
                            }
                          >
                            <Filter className="w-3 h-3" />
                          </PopoverTrigger>
                          <PopoverContent align="start" className="w-56 p-2.5 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-[10pt] font-semibold">Filter {col.label}</span>
                              {activeFilterVal && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setColumnFilters((prev) => ({ ...prev, [col.key]: '' }))
                                  }
                                  className="text-[9pt] text-primary hover:underline"
                                >
                                  Reset
                                </button>
                              )}
                            </div>
                            <Input
                              placeholder={`Cari ${col.label}...`}
                              value={activeFilterVal}
                              onChange={(e) =>
                                setColumnFilters((prev) => ({
                                  ...prev,
                                  [col.key]: e.target.value,
                                }))
                              }
                              className="h-7 text-[10pt]"
                            />
                            {uniqueValues.length > 0 && (
                              <div className="max-h-36 overflow-y-auto space-y-0.5 border-t pt-1.5">
                                {uniqueValues.map((uv) => (
                                  <button
                                    key={uv}
                                    type="button"
                                    onClick={() =>
                                      setColumnFilters((prev) => ({
                                        ...prev,
                                        [col.key]: prev[col.key] === uv ? '' : uv,
                                      }))
                                    }
                                    className={cn(
                                      'w-full text-left px-1.5 py-1 rounded text-[10pt] truncate hover:bg-muted',
                                      activeFilterVal === uv && 'bg-primary/10 text-primary font-medium'
                                    )}
                                  >
                                    {uv}
                                  </button>
                                ))}
                              </div>
                            )}
                          </PopoverContent>
                        </Popover>
                      </div>
                    </div>
                  </TableHead>
                );
              })}
              <TableHead
                style={{ minWidth: 52, width: 52, maxWidth: 52 }}
                className="sticky top-0 right-0 z-30 text-center bg-muted/95 backdrop-blur-sm border-l border-l-border shadow-[-2px_0_6px_-2px_rgba(0,0,0,0.1)]"
              >
                <span className="sr-only">Aksi</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredRows.map((row) => (
              <TableRow key={row.id} className="group h-8">
                {orderedColumns.map((col) => {
                  const isFrozen = frozenKeys.includes(col.key);
                  const isLastFrozen = col.key === lastFrozenKey;
                  const left = stickyOffsets[col.key];
                  const isDropdown = Boolean(DROPDOWN_FIELD_MAP[col.key]);
                  return (
                    <TableCell
                      key={col.key}
                      onClick={() => startCellEdit(row, col.key)}
                      title={isDropdown ? undefined : 'Klik untuk edit langsung'}
                      style={{
                        minWidth: col.width,
                        width: col.width,
                        maxWidth: col.width,
                        left: isFrozen ? left : undefined,
                      }}
                      className={cn(
                        'whitespace-nowrap py-1 px-2.5 text-[10pt] font-sans overflow-hidden',
                        !isDropdown && 'cursor-pointer hover:bg-slate-50',
                        isFrozen && 'sticky z-20 bg-white group-hover:bg-slate-50',
                        isLastFrozen && 'border-r-2 border-r-border shadow-[2px_0_6px_-2px_rgba(0,0,0,0.08)]',
                        col.align === 'right' && 'text-right'
                      )}
                    >
                      {renderCell(row, col)}
                    </TableCell>
                  );
                })}
                <TableCell
                  style={{ minWidth: 52, width: 52, maxWidth: 52 }}
                  className="sticky right-0 z-20 bg-white group-hover:bg-slate-50 text-center py-1 border-l border-l-border shadow-[-2px_0_6px_-2px_rgba(0,0,0,0.08)]"
                >
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          aria-label="Aksi baris LOP"
                        />
                      }
                    >
                      <MoreVertical className="w-4 h-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44">
                      <DropdownMenuItem render={<Link href={`/fo-list/mbb/${row.id}`} />}>
                        <Eye className="w-3.5 h-3.5 mr-2" />
                        Lihat Detail
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => { setIsAddMode(false); setEditModalRow({ ...row }); }}>
                        <Pencil className="w-3.5 h-3.5 mr-2" />
                        Edit Baris
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setLogModalRow(row)}>
                        <History className="w-3.5 h-3.5 mr-2" />
                        Log Perubahan
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={() => handleDeleteRow(row.id)}
                      >
                        <Trash2 className="w-3.5 h-3.5 mr-2" />
                        Hapus Baris
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
            {filteredRows.length === 0 && (
              <TableRow>
                <TableCell colSpan={orderedColumns.length + 1} className="text-center py-8 text-[10pt] text-muted-foreground">
                  Tidak ada data LOP MBB yang cocok dengan pencarian.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Modal Edit / Tambah Lengkap */}
      <Dialog open={!!editModalRow} onOpenChange={(open) => { if (!open) { setEditModalRow(null); setIsAddMode(false); } }}>
        <DialogContent className="w-[95vw] sm:max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{isAddMode ? 'Tambah LOP MBB Baru' : 'Edit LOP MBB'}</DialogTitle>
            <DialogDescription className="text-[10pt]">
              {isAddMode
                ? 'Isi data LOP MBB baru pada form di bawah ini.'
                : 'Ubah data baris LOP secara lengkap. Perubahan akan tercatat di log perubahan.'}
            </DialogDescription>
          </DialogHeader>
          {editModalRow && (
            <div className="space-y-3 py-2">
              {COLUMNS.map((col) => {
                const value = editModalRow[col.key];
                const dropdownCat = DROPDOWN_FIELD_MAP[col.key];
                if (dropdownCat) {
                  const currentVal = String(value ?? '');
                  const rawOptions = masterLop[dropdownCat] || [];
                  const baseOptions =
                    col.key === 'subMilestone'
                      ? getSubMilestoneOptions(editModalRow.milestone, rawOptions)
                      : rawOptions;
                  const options =
                    currentVal && !baseOptions.includes(currentVal)
                      ? [currentVal, ...baseOptions]
                      : baseOptions;
                  return (
                    <div
                      key={col.key}
                      className="grid grid-cols-1 sm:grid-cols-[180px_1fr] items-center gap-1.5 sm:gap-4"
                    >
                      <Label className="text-[10pt] font-medium">{col.label}</Label>
                      <Select
                        value={currentVal}
                        onValueChange={(v) => {
                          if (!v) return;
                          const nextRow = { ...editModalRow, [col.key]: v } as LopMbbRow;
                          if (col.key === 'milestone') {
                            const validSubs = getSubMilestoneOptions(v, masterLop.subMilestone || []);
                            if (!validSubs.includes(nextRow.subMilestone)) {
                              nextRow.subMilestone = validSubs[0] || '-';
                            }
                          }
                          setEditModalRow(nextRow);
                        }}
                      >
                        <SelectTrigger className="h-9 w-full text-[10pt]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {options.map((opt) => (
                            <SelectItem key={opt} value={opt} className="text-[10pt]">
                              {opt}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  );
                }
                const inputType = DATE_KEYS.has(col.key)
                  ? 'date'
                  : NUMBER_KEYS.has(col.key)
                  ? 'number'
                  : 'text';
                return (
                  <div
                    key={col.key}
                    className="grid grid-cols-1 sm:grid-cols-[180px_1fr] items-center gap-1.5 sm:gap-4"
                  >
                    <Label className="text-[10pt] font-medium">{col.label}</Label>
                    <Input
                      type={inputType}
                      value={String(value ?? '')}
                      onChange={(e) => {
                        const raw = e.target.value;
                        const nextVal = NUMBER_KEYS.has(col.key) ? Number(raw || 0) : raw;
                        setEditModalRow({ ...editModalRow, [col.key]: nextVal } as LopMbbRow);
                      }}
                      className="h-9 w-full text-[10pt]"
                    />
                  </div>
                );
              })}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" className="text-[10pt]" onClick={() => setEditModalRow(null)}>
              Batal
            </Button>
            <Button className="text-[10pt]" onClick={handleSaveModalRow}>Simpan Perubahan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Log Perubahan */}
      <Dialog open={!!logModalRow} onOpenChange={(open) => !open && setLogModalRow(null)}>
        <DialogContent className="max-w-xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Log Perubahan</DialogTitle>
            <DialogDescription className="text-[10pt]">
              {logModalRow?.lop}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            {changeLogs.filter((l) => l.rowId === logModalRow?.id).length === 0 ? (
              <p className="text-[10pt] text-muted-foreground text-center py-6">
                Belum ada perubahan tercatat pada baris ini. Coba edit salah satu sel atau gunakan Edit Baris.
              </p>
            ) : (
              changeLogs
                .filter((l) => l.rowId === logModalRow?.id)
                .map((log) => (
                  <div key={log.id} className="rounded-lg border p-3 text-[10pt] space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{log.fieldLabel}</span>
                      <span className="text-muted-foreground text-[10pt]">{log.changedAt}</span>
                    </div>
                    <div className="text-muted-foreground">
                      <span className="line-through text-destructive/80">{log.oldValue}</span>
                      {' → '}
                      <span className="font-medium text-foreground">{log.newValue}</span>
                    </div>
                  </div>
                ))
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" className="text-[10pt]" onClick={() => setLogModalRow(null)}>
              Tutup
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Modal Edit Kolom (Urutan, Freeze, Show/Hide) */}
      <Dialog open={showEditColumns} onOpenChange={setShowEditColumns}>
        <DialogContent className="w-[95vw] sm:max-w-xl max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Edit Kolom Tabel LOP</DialogTitle>
            <DialogDescription className="text-[10pt]">
              Geser urutan (drag &amp; drop atau panah), atur kolom yang di-freeze, atau tampilkan/sembunyikan kolom. Tidak mengubah struktur data Spreadsheet.
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center justify-between gap-2 py-1">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-2.5" />
              <Input
                placeholder="Cari nama kolom..."
                value={columnSearch}
                onChange={(e) => setColumnSearch(e.target.value)}
                className="pl-8 h-8 text-[10pt]"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-[10pt] gap-1 shrink-0"
              onClick={resetColumnsDefault}
            >
              <RotateCcw className="w-3 h-3" />
              Reset Default
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-1 pr-1 border rounded-lg p-2 max-h-[50vh]">
            {orderedAllColumns
              .filter((c) => c.label.toLowerCase().includes(columnSearch.trim().toLowerCase()))
              .map((col, idx) => {
                const isVisible = !hiddenKeys.includes(col.key);
                const isFrozen = frozenKeys.includes(col.key);
                const actualIndex = columnOrder.indexOf(col.key);
                return (
                  <div
                    key={col.key}
                    draggable={!columnSearch.trim()}
                    onDragStart={() => setDraggedColKey(col.key)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (draggedColKey) reorderByDrop(draggedColKey, col.key);
                      setDraggedColKey(null);
                    }}
                    className={cn(
                      'flex items-center justify-between gap-2 px-2 py-1.5 rounded-md border bg-card text-[10pt]',
                      draggedColKey === col.key && 'opacity-50',
                      !isVisible && 'opacity-60 bg-muted/40'
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <GripVertical className="w-3.5 h-3.5 text-muted-foreground cursor-grab shrink-0" />
                      <Checkbox
                        checked={isVisible}
                        onCheckedChange={() => toggleVisibleColumn(col.key)}
                      />
                      <span className="text-muted-foreground w-5 text-[9pt] shrink-0">
                        {idx + 1}.
                      </span>
                      <span className="truncate font-medium">{col.label}</span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        type="button"
                        variant={isFrozen ? 'default' : 'ghost'}
                        size="icon"
                        className="h-6 w-6"
                        title={isFrozen ? 'Lepas Freeze' : 'Freeze Kolom'}
                        onClick={() => toggleFreeze(col.key)}
                      >
                        <Pin className="w-3 h-3" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        disabled={actualIndex <= 0}
                        title="Geser ke atas"
                        onClick={() => moveColumn(col.key, -1)}
                      >
                        <ArrowUp className="w-3 h-3" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        disabled={actualIndex >= columnOrder.length - 1}
                        title="Geser ke bawah"
                        onClick={() => moveColumn(col.key, 1)}
                      >
                        <ArrowDown className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                );
              })}
          </div>

          <DialogFooter>
            <Button className="text-[10pt]" onClick={() => setShowEditColumns(false)}>
              Selesai
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Detil Progress */}
      <Dialog
        open={!!progressModalRow}
        onOpenChange={(open) => !open && setProgressModalRow(null)}
      >
        <DialogContent className="w-[95vw] sm:max-w-lg max-h-[88vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Detil Progress</DialogTitle>
            <DialogDescription className="text-[10pt]">
              {progressModalRow?.lop}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-1 text-[10pt]">
            <div className="grid grid-cols-[130px_1fr_1fr] gap-2 items-center text-[10pt] font-semibold text-muted-foreground">
              <span />
              <span>Plan</span>
              <span>Real</span>
            </div>

            <div className="grid grid-cols-[130px_1fr_1fr] gap-2 items-center">
              <Label className="text-[10pt]">Galian/Rojok</Label>
              <Input
                type="number"
                min={0}
                placeholder="Opsional"
                value={progressDraft.galianPlan ?? ''}
                onChange={(e) =>
                  setProgressDraft((p) => ({
                    ...p,
                    galianPlan: e.target.value === '' ? null : Number(e.target.value),
                  }))
                }
                className="h-9 text-[10pt]"
              />
              <Input
                type="number"
                min={0}
                placeholder="Opsional"
                value={progressDraft.galianReal ?? ''}
                onChange={(e) =>
                  setProgressDraft((p) => ({
                    ...p,
                    galianReal: e.target.value === '' ? null : Number(e.target.value),
                  }))
                }
                className="h-9 text-[10pt]"
              />
            </div>

            <div className="grid grid-cols-[130px_1fr_1fr] gap-2 items-center">
              <Label className="text-[10pt]">Penarikan Kabel</Label>
              <Input
                type="number"
                min={0}
                placeholder="Opsional"
                value={progressDraft.kabelPlan ?? ''}
                onChange={(e) =>
                  setProgressDraft((p) => ({
                    ...p,
                    kabelPlan: e.target.value === '' ? null : Number(e.target.value),
                  }))
                }
                className="h-9 text-[10pt]"
              />
              <Input
                type="number"
                min={0}
                placeholder="Opsional"
                value={progressDraft.kabelReal ?? ''}
                onChange={(e) =>
                  setProgressDraft((p) => ({
                    ...p,
                    kabelReal: e.target.value === '' ? null : Number(e.target.value),
                  }))
                }
                className="h-9 text-[10pt]"
              />
            </div>

            <div className="grid grid-cols-[130px_1fr_1fr] gap-2 items-center">
              <Label className="text-[10pt]">Tanam Tiang</Label>
              <Input
                type="number"
                min={0}
                placeholder="Opsional"
                value={progressDraft.tiangPlan ?? ''}
                onChange={(e) =>
                  setProgressDraft((p) => ({
                    ...p,
                    tiangPlan: e.target.value === '' ? null : Number(e.target.value),
                  }))
                }
                className="h-9 text-[10pt]"
              />
              <Input
                type="number"
                min={0}
                placeholder="Opsional"
                value={progressDraft.tiangReal ?? ''}
                onChange={(e) =>
                  setProgressDraft((p) => ({
                    ...p,
                    tiangReal: e.target.value === '' ? null : Number(e.target.value),
                  }))
                }
                className="h-9 text-[10pt]"
              />
            </div>

            <div className="grid grid-cols-[130px_1fr] gap-2 items-center pt-1">
              <Label className="text-[10pt]">Target Aanwijzing</Label>
              <Input
                type="date"
                value={progressDraft.targetAanwijzing}
                onChange={(e) =>
                  setProgressDraft((p) => ({ ...p, targetAanwijzing: e.target.value }))
                }
                className="h-9 text-[10pt]"
              />
            </div>

            <div className="grid grid-cols-[130px_1fr] gap-2 items-center">
              <Label className="text-[10pt]">Permit Site</Label>
              <Select
                value={progressDraft.permitSite}
                onValueChange={(v) => v && setProgressDraft((p) => ({ ...p, permitSite: v }))}
              >
                <SelectTrigger className="h-9 w-full text-[10pt]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="-" className="text-[10pt]">-</SelectItem>
                  {masterLop.perizinan.map((pOpt) => (
                    <SelectItem key={pOpt} value={pOpt} className="text-[10pt]">
                      {pOpt}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5 pt-1">
              <Label className="text-[10pt] font-semibold">Keterangan Detail</Label>
              <Textarea
                rows={5}
                value={progressDraft.detilProgress}
                onChange={(e) =>
                  setProgressDraft((p) => ({ ...p, detilProgress: e.target.value }))
                }
                className="text-[10pt]"
              />
              <p className="text-[9pt] text-muted-foreground">
                Keterangan baru otomatis diawali tanggal hari ini. Catatan sebelumnya tetap tersimpan.
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              className="text-[10pt]"
              onClick={() => setProgressModalRow(null)}
            >
              Batal
            </Button>
            <Button className="text-[10pt]" onClick={handleSaveProgressModal}>
              Simpan Perubahan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
