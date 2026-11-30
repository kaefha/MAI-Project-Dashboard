'use client';

import React, { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { parseKmlText, type ParsedKmlData } from '@/lib/kml-parser';

const KmlSatelliteMap = dynamic(() => import('@/components/kml-satellite-map'), {
  ssr: false,
  loading: () => (
    <div className="h-80 rounded-lg border bg-muted/40 flex items-center justify-center text-[10pt] text-muted-foreground">
      Memuat peta satelit...
    </div>
  ),
});
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowLeft,
  ClipboardList,
  Download,
  Eye,
  FileCheck2,
  History,
  Info,
  Plus,
  Save,
  Trash2,
  TrendingUp,
  Upload,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { generateBaDocxBlob, generateBaPdfBlob } from '@/lib/ba-document-generator';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import {
  BaSurveiRecord,
  ChangeLogEntry,
  INITIAL_DUMMY_MBB_DATA,
  LopBoqItem,
  BaDocumentType,
  LopMbbRow,
  MBB_COLUMNS,
  TpasPermitStatus,
  WbsTaskItem,
  calcCalendarDays,
  calcWorkDays,
  createDefaultBoqItems,
  createDefaultWbsTasks,
  formatCurrency,
  formatDateId,
  loadMbbRows,
  saveMbbRows,
} from '@/lib/dummy-mbb';
import {
  MasterBoqConfig,
  calcDesignatorMaterialCost,
  createInitialMasterBoqConfig,
  loadMasterBoqConfig,
} from '@/lib/master-boq';

const INFO_GROUPS: Array<{ title: string; keys: Array<keyof LopMbbRow> }> = [
  {
    title: 'Identitas & Lokasi',
    keys: ['lop', 'region', 'district', 'sto', 'tematik', 'batch', 'mandor', 'picMai'],
  },
  {
    title: 'Nilai & Teknis Awal',
    keys: [
      'tanggalWo',
      'nilaiAwal',
      'jarakAwal',
      'catuanAwal',
      'nilaiSurvei',
      'nilaiPrelim',
      'milestoneTower',
      'kategoriTower',
    ],
  },
  {
    title: 'Milestone & Progress',
    keys: ['targetRfi', 'milestone', 'subMilestone', 'kendala', 'target', 'rfs', 'detilProgress', 'barProgress'],
  },
  {
    title: 'Dokumen & Tanggal',
    keys: [
      'evSurvei',
      'kmlExisting',
      'dataTeknis',
      'boq',
      'baSurvei',
      'rekonsiliasi',
      'perizinan',
      'otdr',
      'ut',
      'bast',
      'mos',
      'oa',
      'tpasPermit',
    ],
  },
];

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

export default function LopMbbDetailPage() {
  const params = useParams<{ id: string }>();
  const lopId = params?.id || '';

  const [rows, setRows] = useState<LopMbbRow[]>(INITIAL_DUMMY_MBB_DATA);
  const [draftRow, setDraftRow] = useState<LopMbbRow | null>(null);
  const [isEditingInfo, setIsEditingInfo] = useState(false);

  // Kurva S & Gantt WBS state
  const [wbsTasks, setWbsTasks] = useState<WbsTaskItem[]>(() =>
    createDefaultWbsTasks(INITIAL_DUMMY_MBB_DATA[0])
  );

  // BOQ state
  const [masterBoqConfig, setMasterBoqConfig] = useState<MasterBoqConfig>(() =>
    createInitialMasterBoqConfig()
  );
  const [selectedKhsId, setSelectedKhsId] = useState<string>('khs-a');
  const [boqItems, setBoqItems] = useState<LopBoqItem[]>([]);
  const [selectedDesignator, setSelectedDesignator] = useState<string>('');
  const [boqAwal, setBoqAwal] = useState<number>(0);
  const [boqSurvey, setBoqSurvey] = useState<number>(0);
  const [boqTambah, setBoqTambah] = useState<number>(0);
  const [boqKurang, setBoqKurang] = useState<number>(0);
  const [boqNotes, setBoqNotes] = useState<string>('');

  // BA / Berita Acara state
  const [baRecords, setBaRecords] = useState<BaSurveiRecord[]>([]);
  const [showBaForm, setShowBaForm] = useState(false);
  const [baJenis, setBaJenis] = useState<BaDocumentType>('BA Survei');
  const [previewBa, setPreviewBa] = useState<BaSurveiRecord | null>(null);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);
  const [isDownloadingDocx, setIsDownloadingDocx] = useState(false);
  const [baNomor, setBaNomor] = useState('');
  const [baTanggal, setBaTanggal] = useState('2026-10-30');
  const [baPekerjaan, setBaPekerjaan] = useState(
    'Pengadaan dan Pemasangan OSP FO (Outside Plant Fiber Optic) FTTx TIF'
  );
  const [baTifArea, setBaTifArea] = useState('Medan');
  const [baRegional, setBaRegional] = useState('1 SUMBAGUT');
  const [baPelaksana, setBaPelaksana] = useState('PT Mitra Akses Insani');
  const [baMulaiSurvei, setBaMulaiSurvei] = useState('2026-10-19');
  const [baSelesaiSurvei, setBaSelesaiSurvei] = useState('2026-10-29');
  const [baJudulRute, setBaJudulRute] = useState('');
  const [baPanjangAlur, setBaPanjangAlur] = useState('250m');
  const [baKebutuhanKabel, setBaKebutuhanKabel] = useState('AC-OF-SM-ADSS-12D = 250m');
  const [baDetilBoqKet, setBaDetilBoqKet] = useState('Terlampir');
  const [baKotaTanggal, setBaKotaTanggal] = useState('Medan, Oktober 2026');
  const [baTifSignerName, setBaTifSignerName] = useState('SUNEDY ABDILA');
  const [baTifSignerId, setBaTifSignerId] = useState('850030');
  const [baMaiSignerName, setBaMaiSignerName] = useState('HARUN PARINDURI');
  const [baMaiSignerRole, setBaMaiSignerRole] = useState('SITE MANAGER');
  const [baPhotos, setBaPhotos] = useState<string[]>([]);
  const [baKmlPlan, setBaKmlPlan] = useState('');
  const [baKmlSurvei, setBaKmlSurvei] = useState('');
  const [baKmlPlanData, setBaKmlPlanData] = useState<ParsedKmlData | null>(null);
  const [baKmlSurveiData, setBaKmlSurveiData] = useState<ParsedKmlData | null>(null);
  const [baAlatSurvei, setBaAlatSurvei] = useState('');
  const [baCatatan, setBaCatatan] = useState('');
  const [baStatus, setBaStatus] = useState<BaSurveiRecord['status']>('Draft');

  // Change Log state
  const [logs, setLogs] = useState<ChangeLogEntry[]>([]);

  useEffect(() => {
    const loadedConfig = loadMasterBoqConfig();
    setMasterBoqConfig(loadedConfig);
    if (loadedConfig.khsVersions.length > 0) {
      setSelectedKhsId(loadedConfig.khsVersions[0].id);
    }
    if (loadedConfig.items.length > 0) {
      setSelectedDesignator(loadedConfig.items[0].designator);
    }
    const loaded = loadMbbRows();
    setRows(loaded);
    const found = loaded.find((r) => r.id === lopId);
    if (found) {
      setDraftRow({ ...found });
      setWbsTasks(createDefaultWbsTasks(found));
      setBoqItems(createDefaultBoqItems(found.id));
      setBaTifArea(found.district || 'Medan');
      setBaRegional(found.region || 'Regional 1');
      setBaPelaksana('PT Mitra Akses Insani');
      setBaJudulRute(
        found.catuanAwal ? `${found.sto} ${found.catuanAwal}` : `${found.sto} ${found.lop}`
      );
      setBaPanjangAlur(found.jarakAwal ? `${found.jarakAwal}m` : '250m');
      setBaKotaTanggal(`${found.district || 'Medan'}, Oktober 2026`);
    }
  }, [lopId]);

  const currentRow = useMemo(
    () => rows.find((r) => r.id === lopId) || null,
    [rows, lopId]
  );

  useEffect(() => {
    if (!previewBa || !currentRow) {
      setPdfPreviewUrl(null);
      return;
    }
    let active = true;
    let createdUrl: string | null = null;
    generateBaPdfBlob(previewBa, currentRow, boqItems.length).then((blob) => {
      if (!active) return;
      createdUrl = URL.createObjectURL(blob);
      setPdfPreviewUrl(createdUrl);
    });
    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [previewBa, currentRow, boqItems.length]);

  const handleDownloadBaPdf = async (ba: BaSurveiRecord) => {
    if (!currentRow) return;
    const blob = await generateBaPdfBlob(ba, currentRow, boqItems.length);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(ba.jenisBa || 'BA_Survei').replace(/\s+/g, '_')}_${ba.nomorBa.replace(
      /[^a-zA-Z0-9_-]/g,
      '_'
    )}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadBaDocx = async (ba: BaSurveiRecord) => {
    if (!currentRow) return;
    setIsDownloadingDocx(true);
    try {
      const blob = await generateBaDocxBlob(ba, currentRow, boqItems.length);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(ba.jenisBa || 'BA_Survei').replace(/\s+/g, '_')}_${ba.nomorBa.replace(
        /[^a-zA-Z0-9_-]/g,
        '_'
      )}.docx`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setIsDownloadingDocx(false);
    }
  };

  const pushLog = (fieldLabel: string, oldValue: string, newValue: string) => {
    const now = new Date().toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    setLogs((prev) => [
      {
        id: `${Date.now()}-${Math.random()}`,
        rowId: lopId,
        fieldLabel,
        oldValue: oldValue || '-',
        newValue: newValue || '-',
        changedAt: now,
      },
      ...prev,
    ]);
  };

  const handleSaveInfo = () => {
    if (!draftRow || !currentRow) return;
    for (const col of MBB_COLUMNS) {
      const oldV = String(currentRow[col.key] ?? '');
      const newV = String(draftRow[col.key] ?? '');
      if (oldV !== newV) {
        pushLog(col.label, oldV, newV);
      }
    }
    const nextRows = rows.map((r) => (r.id === draftRow.id ? draftRow : r));
    setRows(nextRows);
    saveMbbRows(nextRows);
    setIsEditingInfo(false);
  };

  const handleAddParentWbs = () => {
    const parentCount = wbsTasks.filter((t) => t.parentId === null).length;
    const code = String(parentCount + 1);
    const nextItem: WbsTaskItem = {
      id: `wbs-p-${Date.now()}`,
      parentId: null,
      wbsCode: code,
      task: `Pekerjaan ${code}`,
      weight: 0,
      actualWeight: 0,
      planStart: currentRow?.tanggalWo || '2026-09-15',
      planEnd: currentRow?.target || '2026-10-15',
      actualStart: '',
      actualEnd: '',
    };
    setWbsTasks((prev) => [...prev, nextItem]);
    pushLog('WBS Gantt', '-', `Tambah Parent: ${nextItem.wbsCode} ${nextItem.task}`);
  };

  const handleAddChildWbs = (parentId: string) => {
    const parent = wbsTasks.find((t) => t.id === parentId);
    if (!parent) return;
    const childCount = wbsTasks.filter((t) => t.parentId === parentId).length;
    const code = `${parent.wbsCode}.${childCount + 1}`;
    const nextChild: WbsTaskItem = {
      id: `wbs-c-${Date.now()}`,
      parentId,
      wbsCode: code,
      task: `Sub Pekerjaan ${code}`,
      weight: 0,
      actualWeight: 0,
      planStart: parent.planStart,
      planEnd: parent.planEnd,
      actualStart: parent.actualStart,
      actualEnd: '',
    };
    setWbsTasks((prev) => {
      const parentIdx = prev.findIndex((t) => t.id === parentId);
      let insertIdx = parentIdx + 1;
      while (insertIdx < prev.length && prev[insertIdx].parentId === parentId) {
        insertIdx++;
      }
      const copy = [...prev];
      copy.splice(insertIdx, 0, nextChild);
      return copy;
    });
    pushLog('WBS Gantt', '-', `Tambah Child: ${nextChild.wbsCode} ${nextChild.task}`);
  };

  const handleUpdateWbsTask = (
    id: string,
    field: keyof WbsTaskItem,
    value: string | number
  ) => {
    setWbsTasks((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const parsed =
          field === 'weight' || field === 'actualWeight'
            ? Math.max(0, Math.min(100, Number(value) || 0))
            : String(value);
        if (
          (field === 'planStart' ||
            field === 'planEnd' ||
            field === 'actualStart' ||
            field === 'actualEnd') &&
          String(item[field]) !== String(parsed)
        ) {
          pushLog(
            `${item.wbsCode} ${item.task} (${field})`,
            String(item[field] || '-'),
            String(parsed || '-')
          );
        }
        return { ...item, [field]: parsed };
      })
    );
  };

  const [ganttDrag, setGanttDrag] = useState<{
    taskId: string;
    startDate: string;
    endDate: string;
  } | null>(null);
  const [ganttPickStart, setGanttPickStart] = useState<{
    taskId: string;
    date: string;
  } | null>(null);

  const handleSetWbsActualRange = (id: string, d1: string, d2: string) => {
    const start = d1 <= d2 ? d1 : d2;
    const end = d1 <= d2 ? d2 : d1;
    setWbsTasks((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextActualWeight = item.actualWeight > 0 ? item.actualWeight : item.weight;
        if (item.actualStart !== start || item.actualEnd !== end) {
          pushLog(
            `${item.wbsCode} ${item.task} (Aktual Gantt)`,
            `${item.actualStart || '-'} s/d ${item.actualEnd || '-'}`,
            `${start} s/d ${end}`
          );
        }
        return {
          ...item,
          actualStart: start,
          actualEnd: end,
          actualWeight: nextActualWeight,
        };
      })
    );
  };

  const handleDeleteWbsTask = (id: string) => {
    setWbsTasks((prev) => prev.filter((t) => t.id !== id && t.parentId !== id));
  };

  const wbsSummary = useMemo(() => {
    const parentMap = new Map<string, WbsTaskItem>();
    const childrenMap = new Map<string, WbsTaskItem[]>();
    for (const item of wbsTasks) {
      if (!item.parentId) {
        parentMap.set(item.id, item);
      } else {
        const list = childrenMap.get(item.parentId) || [];
        list.push(item);
        childrenMap.set(item.parentId, list);
      }
    }

    const parseUtcMs = (dateStr: string): number | null => {
      if (!dateStr) return null;
      const parts = dateStr.split('-').map(Number);
      if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
      return Date.UTC(parts[0], parts[1] - 1, parts[2]);
    };

    const formatUtcDate = (ms: number): string => {
      const d = new Date(ms);
      const y = d.getUTCFullYear();
      const m = String(d.getUTCMonth() + 1).padStart(2, '0');
      const day = String(d.getUTCDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    };

    const getDistributedDates = (startStr: string, endStr: string): string[] => {
      const startMs = parseUtcMs(startStr);
      const endMs = parseUtcMs(endStr);
      if (startMs === null || endMs === null || endMs < startMs) return [];
      const maxSpanMs = 365 * 86400000;
      const clampedEndMs = Math.min(endMs, startMs + maxSpanMs);
      const allDates: string[] = [];
      const workDates: string[] = [];
      for (let ms = startMs; ms <= clampedEndMs; ms += 86400000) {
        const dStr = formatUtcDate(ms);
        const day = new Date(ms).getUTCDay();
        allDates.push(dStr);
        if (day !== 0 && day !== 6) {
          workDates.push(dStr);
        }
      }
      return workDates.length > 0 ? workDates : allDates;
    };

    const resolved = wbsTasks.map((item) => {
      const kids = childrenMap.get(item.id) || [];
      const hasChildren = kids.length > 0;
      const parent = item.parentId ? parentMap.get(item.parentId) : undefined;

      // Child weight is 0-100% within its Parent; effective project weight = (Parent / 100) * Child
      const effectivePlanWeight = item.parentId
        ? parent
          ? (parent.weight / 100) * item.weight
          : item.weight
        : item.weight;
      const effectiveActualWeight = item.parentId
        ? parent
          ? (parent.actualWeight / 100) * item.actualWeight
          : item.actualWeight
        : item.actualWeight;

      const planDates = !hasChildren ? getDistributedDates(item.planStart, item.planEnd) : [];
      const actualDates = !hasChildren ? getDistributedDates(item.actualStart, item.actualEnd) : [];

      const planDailyRate = planDates.length > 0 ? effectivePlanWeight / planDates.length : 0;
      const actualDailyRate = actualDates.length > 0 ? effectiveActualWeight / actualDates.length : 0;

      const planDailyMap = new Map<string, number>();
      for (const d of planDates) {
        planDailyMap.set(d, planDailyRate);
      }
      const actualDailyMap = new Map<string, number>();
      for (const d of actualDates) {
        actualDailyMap.set(d, actualDailyRate);
      }

      return {
        ...item,
        hasChildren,
        weight: Number(item.weight.toFixed(2)),
        actualWeight: Number(item.actualWeight.toFixed(2)),
        effectivePlanWeight: Number(effectivePlanWeight.toFixed(2)),
        effectiveActualWeight: Number(effectiveActualWeight.toFixed(2)),
        planDailyMap,
        actualDailyMap,
        planDays: calcCalendarDays(item.planStart, item.planEnd),
        planWorkDays: calcWorkDays(item.planStart, item.planEnd),
        actualDays: calcCalendarDays(item.actualStart, item.actualEnd),
        actualWorkDays: calcWorkDays(item.actualStart, item.actualEnd),
      };
    });

    // Roll up child daily weights onto Parent rows for display in Gantt View
    const resolvedById = new Map(resolved.map((r) => [r.id, r]));
    for (const r of resolved) {
      if (r.hasChildren) {
        const kids = childrenMap.get(r.id) || [];
        for (const kid of kids) {
          const rk = resolvedById.get(kid.id);
          if (!rk) continue;
          for (const [d, val] of rk.planDailyMap.entries()) {
            r.planDailyMap.set(d, (r.planDailyMap.get(d) || 0) + val);
          }
          for (const [d, val] of rk.actualDailyMap.entries()) {
            r.actualDailyMap.set(d, (r.actualDailyMap.get(d) || 0) + val);
          }
        }
      }
    }

    // Leaf tasks drive total weight, Kurva S, and daily sums (avoiding double counting parents)
    const leaves = resolved.filter((r) => !r.hasChildren);
    const totalWeight = Number(
      leaves.reduce((s, r) => s + r.effectivePlanWeight, 0).toFixed(2)
    );
    const totalActualWeight = Number(
      leaves.reduce((s, r) => s + r.effectiveActualWeight, 0).toFixed(2)
    );

    const allBoundaryMs: number[] = [];
    for (const r of leaves) {
      const ps = parseUtcMs(r.planStart);
      const pe = parseUtcMs(r.planEnd);
      const as = parseUtcMs(r.actualStart);
      const ae = parseUtcMs(r.actualEnd);
      if (ps !== null) allBoundaryMs.push(ps);
      if (pe !== null) allBoundaryMs.push(pe);
      if (as !== null) allBoundaryMs.push(as);
      if (ae !== null) allBoundaryMs.push(ae);
    }

    const minTs = allBoundaryMs.length > 0 ? Math.min(...allBoundaryMs) : Date.now();
    const rawMaxTs = allBoundaryMs.length > 0 ? Math.max(...allBoundaryMs) : minTs + 86400000;
    // Extend Gantt View timeline by +1 month (30 days) so delayed/slipped tasks can be plotted
    const maxTs = Math.min(rawMaxTs + 30 * 86400000, minTs + 400 * 86400000);
    const span = Math.max(rawMaxTs - minTs, 86400000);
    const midTs = minTs + span / 2;
    const toPct = (ts: number) => Math.max(0, Math.min(100, ((ts - minTs) / span) * 100));

    const weekdayLetters = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    const dailyTimeline: {
      ms: number;
      date: string;
      label: string;
      fullDate: string;
      dayNum: number;
      weekdayLetter: string;
      isWeekend: boolean;
      dayOfWeek: number;
      planDailyPct: number;
      actualDailyPct: number;
      planCumPct: number;
      actualCumPct: number;
    }[] = [];

    let cumPlan = 0;
    let cumActual = 0;
    for (let ms = minTs; ms <= maxTs; ms += 86400000) {
      const dateStr = formatUtcDate(ms);
      let planDaily = 0;
      let actualDaily = 0;
      for (const r of leaves) {
        planDaily += r.planDailyMap.get(dateStr) || 0;
        actualDaily += r.actualDailyMap.get(dateStr) || 0;
      }
      cumPlan += planDaily;
      cumActual += actualDaily;

      const d = new Date(ms);
      const dayOfWeek = d.getUTCDay();
      dailyTimeline.push({
        ms,
        date: dateStr,
        label: d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', timeZone: 'UTC' }),
        fullDate: formatDateId(dateStr),
        dayNum: d.getUTCDate(),
        weekdayLetter: weekdayLetters[dayOfWeek],
        isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
        dayOfWeek,
        planDailyPct: Number(planDaily.toFixed(2)),
        actualDailyPct: Number(actualDaily.toFixed(2)),
        planCumPct: Number(cumPlan.toFixed(2)),
        actualCumPct: Number(cumActual.toFixed(2)),
      });
    }

    const chartTimeline = dailyTimeline.filter((d) => d.ms <= rawMaxTs);

    const weeks: { label: string; startLabel: string; colSpan: number }[] = [];
    for (let i = 0; i < dailyTimeline.length; i++) {
      const day = dailyTimeline[i];
      if (i === 0 || day.dayOfWeek === 1) {
        weeks.push({
          label: `Week ${weeks.length + 1}`,
          startLabel: day.fullDate,
          colSpan: 1,
        });
      } else {
        weeks[weeks.length - 1].colSpan += 1;
      }
    }

    const rowsWithGantt = resolved.map((r) => {
      const ps = parseUtcMs(r.planStart) ?? NaN;
      const pe = parseUtcMs(r.planEnd) ?? NaN;
      const as = parseUtcMs(r.actualStart) ?? NaN;
      const ae = parseUtcMs(r.actualEnd) ?? NaN;

      const hasPlan = !Number.isNaN(ps) && !Number.isNaN(pe) && pe >= ps;
      const hasActual = !Number.isNaN(as) && !Number.isNaN(ae) && ae >= as;

      const planLeft = hasPlan ? toPct(ps) : 0;
      const planWidth = hasPlan ? Math.max(2.5, toPct(pe) - planLeft) : 0;
      const actualLeft = hasActual ? toPct(as) : 0;
      const actualWidth = hasActual ? Math.max(2.5, toPct(ae) - actualLeft) : 0;
      const isDelayed = hasPlan && hasActual && ae > pe;
      const varianceDays =
        hasPlan && hasActual ? Math.round((ae - pe) / 86400000) : null;
      const varianceLabel =
        varianceDays === null
          ? ''
          : varianceDays > 0
          ? `Mundur ${varianceDays} hari`
          : varianceDays < 0
          ? `Maju ${Math.abs(varianceDays)} hari`
          : 'Tepat waktu';

      return {
        ...r,
        hasPlan,
        hasActual,
        planLeft,
        planWidth,
        actualLeft,
        actualWidth,
        isDelayed,
        varianceDays,
        varianceLabel,
      };
    });

    return {
      totalWeight,
      totalActualWeight,
      chartTimeline,
      dailyTimeline,
      weeks,
      rows: rowsWithGantt,
      minLabel: formatDateId(formatUtcDate(minTs)),
      midLabel: formatDateId(formatUtcDate(midTs)),
      maxLabel: formatDateId(formatUtcDate(rawMaxTs)),
    };
  }, [wbsTasks]);

  const handleAddBoqItem = () => {
    const master = masterBoqConfig.items.find((m) => m.designator === selectedDesignator);
    if (!master) return;
    const awalVal = Math.max(0, Number(boqAwal) || 0);
    const newItem: LopBoqItem = {
      id: `boq-${Date.now()}`,
      designator: master.designator,
      satuan: master.satuan,
      uraian: master.uraian,
      awal: awalVal,
      survey: 0,
      tambah: 0,
      kurang: awalVal,
      keterangan: boqNotes.trim() || '-',
    };
    setBoqItems((prev) => [...prev, newItem]);
    pushLog('BOQ Item', '-', `${newItem.designator} (Awal: ${awalVal} ${newItem.satuan})`);
    setBoqAwal(0);
    setBoqNotes('');
  };

  const formatBaDateLong = (dateStr: string) => {
    if (!dateStr) return '-';
    const d = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 4 - baPhotos.length);
    for (const file of files) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setBaPhotos((prev) => [...prev, reader.result as string].slice(0, 4));
        }
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const handleCreateBaSurvei = (e: React.FormEvent) => {
    e.preventDefault();
    if (!baNomor.trim()) return;
    const record: BaSurveiRecord = {
      id: `ba-${Date.now()}`,
      jenisBa: baJenis,
      nomorBa: baNomor.trim(),
      tanggalSurvei: baTanggal,
      pelaksana: baPelaksana.trim() || 'PT Mitra Akses Insani',
      catatan: baCatatan.trim() || '-',
      status: baStatus,
      pekerjaan: baPekerjaan.trim(),
      tifArea: baTifArea.trim(),
      regional: baRegional.trim(),
      tanggalMulaiSurvei: baMulaiSurvei,
      tanggalSelesaiSurvei: baSelesaiSurvei,
      judulRute: baJudulRute.trim(),
      panjangAlur: baPanjangAlur.trim(),
      kebutuhanKabel: baKebutuhanKabel.trim(),
      detilBoqKet: baDetilBoqKet.trim() || 'Terlampir',
      kotaTanggal: baKotaTanggal.trim(),
      tifSignerName: baTifSignerName.trim(),
      tifSignerId: baTifSignerId.trim(),
      maiSignerName: baMaiSignerName.trim(),
      maiSignerRole: baMaiSignerRole.trim(),
      photoEvidences: baPhotos,
      kmlPlanFile: baKmlPlan.trim(),
      kmlSurveiFile: baKmlSurvei.trim(),
      kmlPlanData: baKmlPlanData,
      kmlSurveiData: baKmlSurveiData,
      alatSurvei: baAlatSurvei.trim(),
    };
    setBaRecords((prev) => [record, ...prev]);
    setPreviewBa(record);
    pushLog(baJenis, '-', `${record.nomorBa} (${record.status})`);
    setBaNomor('');
    setBaCatatan('');
    setBaPhotos([]);
    setBaKmlPlanData(null);
    setBaKmlSurveiData(null);
    setShowBaForm(false);
  };

  const boqSummary = useMemo(() => {
    const masterMap = new Map(masterBoqConfig.items.map((m) => [m.designator, m]));
    let totalKhs = 0;
    let totalBomMaterial = 0;
    const materialAgg = new Map<
      string,
      { materialName: string; unit: string; totalQty: number; unitPrice: number; totalCost: number }
    >();

    const rowsComputed = boqItems.map((item) => {
      const master = masterMap.get(item.designator);
      const tambah = Math.max(0, item.survey - item.awal);
      const kurang = Math.max(0, item.awal - item.survey);
      const qtyFinal = Math.max(0, item.awal + tambah - kurang);
      const khsPrice = master?.prices[selectedKhsId] || { material: 0, jasa: 0 };
      const unitKhsPrice = khsPrice.material + khsPrice.jasa;
      const lineKhsTotal = qtyFinal * unitKhsPrice;
      const unitBomCost = master ? calcDesignatorMaterialCost(master) : 0;
      const lineBomTotal = qtyFinal * unitBomCost;

      totalKhs += lineKhsTotal;
      totalBomMaterial += lineBomTotal;

      if (master?.materials?.length) {
        for (const comp of master.materials) {
          const key = `${comp.materialName}__${comp.unit}`;
          const addQty = qtyFinal * comp.qtyPerDesignator;
          const addCost = addQty * comp.unitPrice;
          const existing = materialAgg.get(key);
          if (existing) {
            existing.totalQty += addQty;
            existing.totalCost += addCost;
          } else {
            materialAgg.set(key, {
              materialName: comp.materialName,
              unit: comp.unit,
              totalQty: addQty,
              unitPrice: comp.unitPrice,
              totalCost: addCost,
            });
          }
        }
      }

      return {
        ...item,
        uraian: master?.uraian || item.uraian || '-',
        tambah,
        kurang,
        qtyFinal,
        unitKhsPrice,
        lineKhsTotal,
        lineBomTotal,
      };
    });

    return {
      rows: rowsComputed,
      totalKhs,
      totalBomMaterial,
      materialBreakdown: Array.from(materialAgg.values()),
    };
  }, [boqItems, masterBoqConfig.items, selectedKhsId]);

  if (!currentRow || !draftRow) {
    return (
      <div className="space-y-4">
        <Link href="/fo-list/mbb">
          <Button variant="outline" size="sm" className="gap-1.5">
            <ArrowLeft className="w-4 h-4" />
            Kembali ke FO List MBB
          </Button>
        </Link>
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            Data LOP tidak ditemukan.
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5 text-[10pt] font-sans">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <Link href="/fo-list/mbb">
            <Button variant="ghost" size="sm" className="h-8 px-2 -ml-2 gap-1.5 text-muted-foreground">
              <ArrowLeft className="w-4 h-4" />
              Kembali ke FO List MBB
            </Button>
          </Link>
          <h1 className="text-xl font-bold tracking-tight">{currentRow.lop}</h1>
          <div className="mt-2.5 mb-1 flex flex-wrap items-center gap-3">
            <Badge variant="outline" className="px-3 py-1">
              {currentRow.region}
            </Badge>
            <Badge variant="outline" className="px-3 py-1">
              {currentRow.district} ({currentRow.sto})
            </Badge>
            <Badge variant="secondary" className="px-3 py-1">
              {currentRow.batch}
            </Badge>
            <Badge
              variant={currentRow.rfs === 'At Risk' ? 'destructive' : 'default'}
              className="px-3 py-1"
            >
              {currentRow.rfs}
            </Badge>
            <span className="ml-1 text-[10pt] text-muted-foreground">
              Progress: <strong>{currentRow.barProgress}%</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="info" className="space-y-4">
        <TabsList className="flex flex-wrap h-auto gap-1">
          <TabsTrigger value="info" className="gap-1.5">
            <Info className="w-3.5 h-3.5" />
            Informasi LOP
          </TabsTrigger>
          <TabsTrigger value="kurva-s" className="gap-1.5">
            <TrendingUp className="w-3.5 h-3.5" />
            Kurva S
          </TabsTrigger>
          <TabsTrigger value="boq" className="gap-1.5">
            <ClipboardList className="w-3.5 h-3.5" />
            List BOQ ({boqItems.length})
          </TabsTrigger>
          <TabsTrigger value="berita-acara" className="gap-1.5">
            <FileCheck2 className="w-3.5 h-3.5" />
            Berita Acara ({baRecords.length})
          </TabsTrigger>
          <TabsTrigger value="logs" className="gap-1.5">
            <History className="w-3.5 h-3.5" />
            Log Perubahan ({logs.length})
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Informasi LOP */}
        <TabsContent value="info" className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-[10pt] text-muted-foreground">
              Menampilkan detail lengkap khusus untuk LOP ini.
            </p>
            <div className="flex items-center gap-2">
              {isEditingInfo ? (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setDraftRow({ ...currentRow });
                      setIsEditingInfo(false);
                    }}
                  >
                    Batal
                  </Button>
                  <Button size="sm" className="gap-1.5" onClick={handleSaveInfo}>
                    <Save className="w-3.5 h-3.5" />
                    Simpan Perubahan
                  </Button>
                </>
              ) : (
                <Button size="sm" variant="outline" onClick={() => setIsEditingInfo(true)}>
                  Edit Informasi LOP
                </Button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {INFO_GROUPS.map((group) => (
              <Card key={group.title}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">{group.title}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {group.keys.map((key) => {
                    const col = MBB_COLUMNS.find((c) => c.key === key);
                    if (!col) return null;
                    const val = draftRow[key];
                    return (
                      <div
                        key={key}
                        className="grid grid-cols-[140px_1fr] items-center gap-3 text-[10pt] border-b border-border/50 pb-2 last:border-0 last:pb-0"
                      >
                        <span className="text-muted-foreground font-medium">{col.label}</span>
                        {isEditingInfo ? (
                          key === 'tpasPermit' ? (
                            <Select
                              value={draftRow.tpasPermit}
                              onValueChange={(v) =>
                                setDraftRow({ ...draftRow, tpasPermit: v as TpasPermitStatus })
                              }
                            >
                              <SelectTrigger className="h-8 text-[10pt]">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Approved">Approved</SelectItem>
                                <SelectItem value="In Progress">In Progress</SelectItem>
                                <SelectItem value="Pending">Pending</SelectItem>
                                <SelectItem value="Need Revision">Need Revision</SelectItem>
                                <SelectItem value="N/A">N/A</SelectItem>
                              </SelectContent>
                            </Select>
                          ) : (
                            <Input
                              type={
                                DATE_KEYS.has(key)
                                  ? 'date'
                                  : NUMBER_KEYS.has(key)
                                  ? 'number'
                                  : 'text'
                              }
                              value={String(val ?? '')}
                              onChange={(e) => {
                                const raw = e.target.value;
                                const next = NUMBER_KEYS.has(key) ? Number(raw || 0) : raw;
                                setDraftRow({ ...draftRow, [key]: next } as LopMbbRow);
                              }}
                              className="h-8 text-[10pt]"
                            />
                          )
                        ) : (
                          <span className="font-medium text-foreground">
                            {DATE_KEYS.has(key)
                              ? formatDateId(String(val))
                              : key === 'nilaiAwal' || key === 'nilaiSurvei' || key === 'nilaiPrelim'
                              ? formatCurrency(Number(val))
                              : key === 'jarakAwal'
                              ? `${Number(val).toLocaleString('id-ID')} m`
                              : key === 'barProgress'
                              ? `${val}%`
                              : String(val || '-')}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Tab 2: Kurva S (Berbasis WBS) */}
        <TabsContent value="kurva-s" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <CardTitle className="text-base">Kurva S — WBS Plan vs Aktual</CardTitle>
                  <CardDescription className="text-[10pt]">
                    Grafik kumulatif berdasarkan Pekerjaan (WBS), Bobot (%), Plan (%), dan Aktual (%).
                  </CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={wbsSummary.totalWeight === 100 ? 'secondary' : 'destructive'}
                    className="text-[10pt]"
                  >
                    Total Weight: {wbsSummary.totalWeight}%
                  </Badge>
                  <Badge variant="default" className="text-[10pt]">
                    Aktual Selesai: {wbsSummary.totalActualWeight}%
                  </Badge>
                  <Button size="sm" className="h-8 text-[10pt] gap-1" onClick={handleAddParentWbs}>
                    <Plus className="w-3.5 h-3.5" />
                    Tambah Parent WBS
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={wbsSummary.chartTimeline}
                    margin={{ top: 10, right: 20, left: 0, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} minTickGap={18} />
                    <YAxis
                      domain={[0, (dataMax: number) => Math.max(100, Math.ceil(dataMax / 10) * 10)]}
                      unit="%"
                      tick={{ fontSize: 11 }}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || payload.length === 0) return null;
                        const rowData = payload[0].payload;
                        return (
                          <div className="rounded-lg border bg-popover p-2.5 text-[10pt] shadow-md space-y-1 max-w-xs">
                            <p className="font-semibold">{rowData.fullDate}</p>
                            <div className="text-blue-600 font-medium">
                              <p>Plan Kumulatif: {rowData.planCumPct}%</p>
                              <p className="text-xs opacity-85">
                                Plan Harian: +{rowData.planDailyPct}%
                              </p>
                            </div>
                            <div className="text-emerald-600 font-medium">
                              <p>Aktual Kumulatif: {rowData.actualCumPct}%</p>
                              <p className="text-xs opacity-85">
                                Aktual Harian: +{rowData.actualDailyPct}%
                              </p>
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="planCumPct"
                      name="Plan Kumulatif (%)"
                      stroke="#2563eb"
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{ r: 5 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="actualCumPct"
                      name="Aktual Kumulatif (%)"
                      stroke="#16a34a"
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Tabs defaultValue="wbs" className="space-y-3">
            <TabsList>
              <TabsTrigger value="wbs" className="text-[10pt]">
                Tabel WBS &amp; Gantt
              </TabsTrigger>
              <TabsTrigger value="gantt" className="text-[10pt]">
                Gantt View
              </TabsTrigger>
            </TabsList>

            <TabsContent value="wbs">
              <Table containerClassName="max-h-[65vh] overflow-auto">
                <TableHeader>
                  <TableRow className="bg-muted/70">
                    <TableHead
                      colSpan={2}
                      className="sticky left-0 z-30 text-center text-[10pt] font-bold border-r shadow-[2px_0_6px_-2px_rgba(0,0,0,0.08)] bg-blue-50 dark:bg-blue-950"
                    >
                      WBS &amp; Task
                    </TableHead>
                    <TableHead colSpan={5} className="text-center text-[10pt] font-bold border-r bg-blue-50/70 dark:bg-blue-950/30">
                      Baseline
                    </TableHead>
                    <TableHead colSpan={5} className="text-center text-[10pt] font-bold border-r bg-emerald-50/70 dark:bg-emerald-950/30">
                      Aktual
                    </TableHead>
                    <TableHead className="text-center text-[10pt] font-bold border-r min-w-[200px]">
                      Gantt Chart
                    </TableHead>
                    <TableHead className="text-center text-[10pt] font-bold w-24">
                      Aksi
                    </TableHead>
                  </TableRow>
                  <TableRow className="bg-muted/40">
                    <TableHead className="sticky left-0 z-30 min-w-[88px] w-[88px] bg-background dark:bg-card text-[10pt] whitespace-nowrap">
                      WBS
                    </TableHead>
                    <TableHead className="sticky left-[88px] z-30 min-w-[210px] w-[210px] bg-background dark:bg-card text-[10pt] whitespace-nowrap border-r shadow-[2px_0_6px_-2px_rgba(0,0,0,0.08)]">
                      Task
                    </TableHead>
                    <TableHead className="text-[10pt] whitespace-nowrap text-right">Weight (%)</TableHead>
                    <TableHead className="text-[10pt] whitespace-nowrap text-right">Days</TableHead>
                    <TableHead className="text-[10pt] whitespace-nowrap">Plan Start</TableHead>
                    <TableHead className="text-[10pt] whitespace-nowrap">Plan End Date</TableHead>
                    <TableHead className="text-[10pt] whitespace-nowrap text-right border-r">Work Plan Duration</TableHead>
                    <TableHead className="text-[10pt] whitespace-nowrap text-right">Weight (%)</TableHead>
                    <TableHead className="text-[10pt] whitespace-nowrap text-right">Days</TableHead>
                    <TableHead className="text-[10pt] whitespace-nowrap">Plan Start (Aktual)</TableHead>
                    <TableHead className="text-[10pt] whitespace-nowrap">Plan End Date (Aktual)</TableHead>
                    <TableHead className="text-[10pt] whitespace-nowrap text-right border-r">Work Plan Duration</TableHead>
                    <TableHead className="text-[10pt] whitespace-nowrap border-r">
                      <div className="flex justify-between text-muted-foreground font-normal">
                        <span>{wbsSummary.minLabel}</span>
                        <span>{wbsSummary.maxLabel}</span>
                      </div>
                    </TableHead>
                    <TableHead className="text-[10pt] text-center">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {wbsSummary.rows.map((r) => {
                    const isParent = r.parentId === null;
                    return (
                      <TableRow
                        key={r.id}
                        className={isParent ? 'bg-muted/30 font-medium' : 'bg-card'}
                      >
                        <TableCell
                          className={`sticky left-0 z-20 min-w-[88px] w-[88px] text-[10pt] whitespace-nowrap ${
                            isParent ? 'bg-muted/95' : 'bg-card'
                          }`}
                        >
                          <Input
                            value={r.wbsCode}
                            onChange={(e) => handleUpdateWbsTask(r.id, 'wbsCode', e.target.value)}
                            className={`h-7 w-14 text-[10pt] ${isParent ? 'font-semibold' : 'ml-3'}`}
                          />
                        </TableCell>
                        <TableCell
                          className={`sticky left-[88px] z-20 min-w-[210px] w-[210px] border-r shadow-[2px_0_6px_-2px_rgba(0,0,0,0.08)] text-[10pt] ${
                            isParent ? 'bg-muted/95' : 'bg-card'
                          }`}
                        >
                          <Input
                            value={r.task}
                            onChange={(e) => handleUpdateWbsTask(r.id, 'task', e.target.value)}
                            className={`h-7 min-w-[190px] text-[10pt] ${isParent ? 'font-semibold' : ''}`}
                          />
                        </TableCell>
                        <TableCell className="text-[10pt] text-right">
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            value={r.weight}
                            onChange={(e) => handleUpdateWbsTask(r.id, 'weight', e.target.value)}
                            className="h-7 w-16 text-[10pt] text-right ml-auto"
                          />
                        </TableCell>
                        <TableCell className="text-[10pt] text-right whitespace-nowrap">
                          {r.planDays} d
                        </TableCell>
                        <TableCell className="text-[10pt]">
                          <Input
                            type="date"
                            value={r.planStart}
                            onChange={(e) => handleUpdateWbsTask(r.id, 'planStart', e.target.value)}
                            className="h-7 w-32 text-[10pt]"
                          />
                        </TableCell>
                        <TableCell className="text-[10pt]">
                          <Input
                            type="date"
                            value={r.planEnd}
                            onChange={(e) => handleUpdateWbsTask(r.id, 'planEnd', e.target.value)}
                            className="h-7 w-32 text-[10pt]"
                          />
                        </TableCell>
                        <TableCell className="text-[10pt] text-right whitespace-nowrap border-r">
                          {r.planWorkDays} wd
                        </TableCell>

                        {/* Aktual */}
                        <TableCell className="text-[10pt] text-right">
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            value={r.actualWeight}
                            onChange={(e) => handleUpdateWbsTask(r.id, 'actualWeight', e.target.value)}
                            className="h-7 w-16 text-[10pt] text-right ml-auto"
                          />
                        </TableCell>
                        <TableCell className="text-[10pt] text-right whitespace-nowrap">
                          {r.actualDays} d
                        </TableCell>
                        <TableCell className="text-[10pt]">
                          <Input
                            type="date"
                            value={r.actualStart}
                            onChange={(e) => handleUpdateWbsTask(r.id, 'actualStart', e.target.value)}
                            className="h-7 w-32 text-[10pt]"
                          />
                        </TableCell>
                        <TableCell className="text-[10pt]">
                          <Input
                            type="date"
                            value={r.actualEnd}
                            onChange={(e) => handleUpdateWbsTask(r.id, 'actualEnd', e.target.value)}
                            className="h-7 w-32 text-[10pt]"
                          />
                        </TableCell>
                        <TableCell className="text-[10pt] text-right whitespace-nowrap border-r">
                          {r.actualWorkDays} wd
                        </TableCell>

                        {/* Inline Gantt Bar */}
                        <TableCell
                          className="border-r min-w-[200px]"
                          title={`Baseline: ${formatDateId(r.planStart)} - ${formatDateId(r.planEnd)}\nAktual: ${formatDateId(r.actualStart)} - ${formatDateId(r.actualEnd)}${
                            r.varianceLabel ? `\nStatus: ${r.varianceLabel}` : ''
                          }`}
                        >
                          <div className="space-y-1">
                            <div
                              className="relative h-2.5 rounded bg-muted/60 overflow-hidden"
                              title={`Baseline: ${formatDateId(r.planStart)} - ${formatDateId(r.planEnd)}${
                                r.varianceLabel ? ` (${r.varianceLabel})` : ''
                              }`}
                            >
                              {r.hasPlan && (
                                <div
                                  className="absolute top-0 bottom-0 rounded bg-blue-600/85"
                                  style={{ left: `${r.planLeft}%`, width: `${r.planWidth}%` }}
                                />
                              )}
                            </div>
                            <div
                              className="relative h-2.5 rounded bg-muted/60 overflow-hidden"
                              title={`Aktual: ${formatDateId(r.actualStart)} - ${formatDateId(r.actualEnd)}${
                                r.varianceLabel ? ` — ${r.varianceLabel}` : ''
                              }`}
                            >
                              {r.hasActual && (
                                <div
                                  className={`absolute top-0 bottom-0 rounded ${
                                    r.isDelayed ? 'bg-amber-500' : 'bg-emerald-600'
                                  }`}
                                  style={{ left: `${r.actualLeft}%`, width: `${r.actualWidth}%` }}
                                />
                              )}
                            </div>
                          </div>
                        </TableCell>

                        {/* Actions */}
                        <TableCell className="text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1">
                            {isParent && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 px-1.5 text-[10pt]"
                                title="Tambah Child WBS"
                                onClick={() => handleAddChildWbs(r.id)}
                              >
                                <Plus className="w-3 h-3" />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-destructive"
                              onClick={() => handleDeleteWbsTask(r.id)}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TabsContent>

            <TabsContent value="gantt">
              <Card>
                <CardHeader className="pb-2">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <CardTitle className="text-base">
                        Gantt View — Distribusi Harian &amp; Mingguan (+1 Bulan Buffer)
                      </CardTitle>
                      <CardDescription className="text-[10pt]">
                        Background biru = jadwal Plan. Drag atau klik 2 tanggal pada baris Child WBS
                        untuk mengisi rentang Aktual (otomatis sinkron ke Tabel WBS &amp; Kurva S).
                      </CardDescription>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-[10pt]">
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 h-2.5 rounded-sm bg-blue-100 border border-blue-400 inline-block" />{' '}
                        Background Plan
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 h-2.5 rounded-sm bg-emerald-500/25 border-b-2 border-emerald-600 inline-block" />{' '}
                        Aktual (On Time)
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 h-2.5 rounded-sm bg-amber-500/25 border-b-2 border-amber-500 inline-block" />{' '}
                        Aktual (Mundur)
                      </span>
                    </div>
                  </div>
                  {ganttPickStart && (
                    <div className="mt-2 flex items-center justify-between rounded-md border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-[10pt] text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
                      <span>
                        Tanggal mulai Aktual dipilih ({formatDateId(ganttPickStart.date)}). Klik
                        tanggal akhir Aktual pada baris yang sama (atau klik ulang tanggal yang sama
                        untuk 1 hari).
                      </span>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 px-2 text-[10pt]"
                        onClick={() => setGanttPickStart(null)}
                      >
                        Batal
                      </Button>
                    </div>
                  )}
                </CardHeader>
                <CardContent className="p-0">
                  <div
                    className="overflow-x-auto border-t select-none"
                    onMouseUp={() => {
                      if (ganttDrag) {
                        if (ganttDrag.startDate !== ganttDrag.endDate) {
                          handleSetWbsActualRange(
                            ganttDrag.taskId,
                            ganttDrag.startDate,
                            ganttDrag.endDate
                          );
                          setGanttPickStart(null);
                        }
                        setGanttDrag(null);
                      }
                    }}
                    onMouseLeave={() => {
                      if (ganttDrag) {
                        if (ganttDrag.startDate !== ganttDrag.endDate) {
                          handleSetWbsActualRange(
                            ganttDrag.taskId,
                            ganttDrag.startDate,
                            ganttDrag.endDate
                          );
                          setGanttPickStart(null);
                        }
                        setGanttDrag(null);
                      }
                    }}
                  >
                    <table className="w-max min-w-full border-collapse text-[10pt]">
                      <thead>
                        {/* Row 1: Weeks */}
                        <tr className="bg-purple-100/80 dark:bg-purple-950/50 text-foreground">
                          <th
                            rowSpan={2}
                            className="sticky left-0 z-20 min-w-[230px] max-w-[260px] bg-purple-100 dark:bg-purple-950 border-b border-r px-3 py-2 text-left font-semibold align-middle"
                          >
                            WBS / Pekerjaan
                          </th>
                          <th
                            rowSpan={2}
                            className="sticky left-[230px] z-20 min-w-[76px] bg-purple-100 dark:bg-purple-950 border-b border-r px-2 py-2 text-right font-semibold align-middle"
                          >
                            Bobot (%)
                          </th>
                          {wbsSummary.weeks.map((wk, idx) => (
                            <th
                              key={`${wk.label}-${idx}`}
                              colSpan={wk.colSpan}
                              className="border-b border-r px-2 py-1 text-center font-semibold whitespace-nowrap"
                            >
                              <div>{wk.label}</div>
                              <div className="text-[9pt] font-normal text-muted-foreground">
                                {wk.startLabel}
                              </div>
                            </th>
                          ))}
                        </tr>
                        {/* Row 2: Day numbers + weekday letters */}
                        <tr className="bg-purple-50/90 dark:bg-purple-950/30 text-foreground">
                          {wbsSummary.dailyTimeline.map((d) => (
                            <th
                              key={d.date}
                              className={`min-w-[46px] border-b border-r px-1 py-1 text-center font-medium ${
                                d.isWeekend ? 'bg-muted/70 text-muted-foreground' : ''
                              }`}
                              title={d.fullDate}
                            >
                              <div>{d.dayNum}</div>
                              <div className="text-[9pt] text-muted-foreground">
                                {d.weekdayLetter}
                              </div>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {wbsSummary.rows.map((g) => {
                          const isParent = g.parentId === null;
                          return (
                            <tr
                              key={g.id}
                              className={
                                isParent
                                  ? 'bg-muted/35 font-semibold hover:bg-muted/50'
                                  : 'hover:bg-muted/20'
                              }
                            >
                              <td
                                className={`sticky left-0 z-10 border-b border-r px-3 py-1.5 truncate max-w-[260px] ${
                                  isParent
                                    ? 'bg-muted/95 font-semibold'
                                    : 'bg-background pl-6 text-muted-foreground'
                                }`}
                                title={`${g.wbsCode} ${g.task}`}
                              >
                                {g.wbsCode} {g.task}
                              </td>
                              <td
                                className={`sticky left-[230px] z-10 border-b border-r px-2 py-1.5 text-right tabular-nums ${
                                  isParent ? 'bg-muted/95' : 'bg-background'
                                }`}
                                title={
                                  isParent
                                    ? `Bobot Total Proyek: ${g.weight}%`
                                    : `Bobot dalam Parent: ${g.weight}% (Efektif Proyek: ${g.effectivePlanWeight}%)`
                                }
                              >
                                {isParent ? `${g.weight}%` : `${g.effectivePlanWeight}%`}
                              </td>
                              {wbsSummary.dailyTimeline.map((d) => {
                                const pVal = g.planDailyMap.get(d.date) || 0;
                                const aVal = g.actualDailyMap.get(d.date) || 0;
                                const hasP = pVal > 0;
                                const hasA = aVal > 0;
                                const isEditableLeaf = !g.hasChildren;

                                const dragMin =
                                  ganttDrag && ganttDrag.taskId === g.id
                                    ? ganttDrag.startDate <= ganttDrag.endDate
                                      ? ganttDrag.startDate
                                      : ganttDrag.endDate
                                    : null;
                                const dragMax =
                                  ganttDrag && ganttDrag.taskId === g.id
                                    ? ganttDrag.startDate <= ganttDrag.endDate
                                      ? ganttDrag.endDate
                                      : ganttDrag.startDate
                                    : null;
                                const inDragPreview =
                                  dragMin !== null &&
                                  dragMax !== null &&
                                  d.date >= dragMin &&
                                  d.date <= dragMax;
                                const isPickStartCell =
                                  ganttPickStart?.taskId === g.id &&
                                  ganttPickStart.date === d.date;

                                const bgClass = hasP
                                  ? 'bg-blue-100/80 dark:bg-blue-950/45 text-blue-900 dark:text-blue-200'
                                  : d.isWeekend
                                  ? 'bg-muted/30'
                                  : '';

                                return (
                                  <td
                                    key={`${g.id}-${d.date}`}
                                    onMouseDown={() => {
                                      if (!isEditableLeaf) return;
                                      setGanttDrag({
                                        taskId: g.id,
                                        startDate: d.date,
                                        endDate: d.date,
                                      });
                                    }}
                                    onMouseEnter={() => {
                                      if (!isEditableLeaf || !ganttDrag || ganttDrag.taskId !== g.id)
                                        return;
                                      setGanttDrag((prev) =>
                                        prev ? { ...prev, endDate: d.date } : null
                                      );
                                    }}
                                    onMouseUp={(e) => {
                                      if (!isEditableLeaf) return;
                                      e.stopPropagation();
                                      if (ganttDrag && ganttDrag.taskId === g.id) {
                                        if (ganttDrag.startDate !== ganttDrag.endDate) {
                                          handleSetWbsActualRange(
                                            g.id,
                                            ganttDrag.startDate,
                                            ganttDrag.endDate
                                          );
                                          setGanttPickStart(null);
                                        } else if (
                                          ganttPickStart &&
                                          ganttPickStart.taskId === g.id
                                        ) {
                                          handleSetWbsActualRange(
                                            g.id,
                                            ganttPickStart.date,
                                            d.date
                                          );
                                          setGanttPickStart(null);
                                        } else {
                                          setGanttPickStart({ taskId: g.id, date: d.date });
                                        }
                                        setGanttDrag(null);
                                      }
                                    }}
                                    className={`relative border-b border-r border-dashed px-1 py-1.5 text-center tabular-nums text-[9pt] ${bgClass} ${
                                      isEditableLeaf
                                        ? 'cursor-pointer hover:ring-1 hover:ring-inset hover:ring-emerald-500'
                                        : ''
                                    } ${
                                      inDragPreview
                                        ? 'ring-2 ring-inset ring-emerald-500 bg-emerald-200/60 dark:bg-emerald-900/50'
                                        : ''
                                    } ${
                                      isPickStartCell
                                        ? 'ring-2 ring-inset ring-emerald-600'
                                        : ''
                                    }`}
                                    title={`${g.wbsCode} ${g.task} — ${d.fullDate}\nPlan: ${pVal.toFixed(
                                      2
                                    )}% | Aktual: ${aVal.toFixed(2)}%${
                                      g.varianceLabel ? `\nStatus: ${g.varianceLabel}` : ''
                                    }${
                                      isEditableLeaf
                                        ? '\n(Drag atau klik 2 tanggal untuk ubah Aktual)'
                                        : ''
                                    }`}
                                  >
                                    <span className="relative z-10">
                                      {hasP ? `${pVal.toFixed(2)}%` : hasA ? `${aVal.toFixed(2)}%` : ''}
                                    </span>
                                    {hasA && (
                                      <span
                                        className={`absolute left-0 right-0 bottom-0 h-1 ${
                                          g.isDelayed ? 'bg-amber-500' : 'bg-emerald-600'
                                        }`}
                                      />
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot>
                        {/* Summary Row 1: Daily Plan / Actual (%) */}
                        <tr className="bg-slate-100 dark:bg-slate-900 font-medium border-t-2">
                          <td className="sticky left-0 z-10 bg-slate-100 dark:bg-slate-900 border-b border-r px-3 py-1.5">
                            Progress Harian (Plan / Aktual)
                          </td>
                          <td className="sticky left-[230px] z-10 bg-slate-100 dark:bg-slate-900 border-b border-r px-2 py-1.5 text-right text-muted-foreground">
                            / hari
                          </td>
                          {wbsSummary.dailyTimeline.map((d) => (
                            <td
                              key={`daily-${d.date}`}
                              className="border-b border-r px-1 py-1.5 text-center tabular-nums text-[9pt]"
                              title={`${d.fullDate}\nPlan Harian: ${d.planDailyPct}%\nAktual Harian: ${d.actualDailyPct}%`}
                            >
                              <div className="text-blue-700 dark:text-blue-300">
                                {d.planDailyPct.toFixed(2)}%
                              </div>
                              <div className="text-emerald-700 dark:text-emerald-300">
                                {d.actualDailyPct.toFixed(2)}%
                              </div>
                            </td>
                          ))}
                        </tr>
                        {/* Summary Row 2: Cumulative Plan / Actual (%) */}
                        <tr className="bg-slate-200/80 dark:bg-slate-800 font-semibold">
                          <td className="sticky left-0 z-10 bg-slate-200 dark:bg-slate-800 border-r px-3 py-1.5">
                            Kumulatif (Plan / Aktual)
                          </td>
                          <td className="sticky left-[230px] z-10 bg-slate-200 dark:bg-slate-800 border-r px-2 py-1.5 text-right tabular-nums">
                            {wbsSummary.totalWeight}%
                          </td>
                          {wbsSummary.dailyTimeline.map((d) => (
                            <td
                              key={`cum-${d.date}`}
                              className="border-r px-1 py-1.5 text-center tabular-nums text-[9pt]"
                              title={`${d.fullDate}\nPlan Kumulatif: ${d.planCumPct}%\nAktual Kumulatif: ${d.actualCumPct}%`}
                            >
                              <div className="text-blue-700 dark:text-blue-300">
                                {d.planCumPct.toFixed(2)}%
                              </div>
                              <div className="text-emerald-700 dark:text-emerald-300">
                                {d.actualCumPct.toFixed(2)}%
                              </div>
                            </td>
                          ))}
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </TabsContent>

        {/* Tab 3: List BOQ */}
        <TabsContent value="boq" className="space-y-4">
          {(() => {
            const deltaNilai = boqSummary.totalKhs - currentRow.nilaiAwal;
            const deltaPct =
              currentRow.nilaiAwal > 0 ? (deltaNilai / currentRow.nilaiAwal) * 100 : 0;
            return (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <Card>
                  <CardContent className="pt-4">
                    <p className="text-[10pt] text-muted-foreground">Total Item BOQ</p>
                    <p className="text-lg font-bold">{boqItems.length} Designator</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-4">
                    <p className="text-[10pt] text-muted-foreground">Total Nilai BOQ (KHS)</p>
                    <p className="text-lg font-bold">{formatCurrency(boqSummary.totalKhs)}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-4">
                    <p className="text-[10pt] text-muted-foreground">Total Nilai Material (BOM)</p>
                    <p className="text-lg font-bold text-primary">
                      {formatCurrency(boqSummary.totalBomMaterial)}
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-4">
                    <p className="text-[10pt] text-muted-foreground">Nilai Awal LOP</p>
                    <p className="text-lg font-bold">{formatCurrency(currentRow.nilaiAwal)}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-4">
                    <p className="text-[10pt] text-muted-foreground">Kenaikan (BOQ vs Awal)</p>
                    <p
                      className={`text-lg font-bold ${
                        deltaNilai > 0
                          ? 'text-emerald-600'
                          : deltaNilai < 0
                          ? 'text-rose-600'
                          : 'text-foreground'
                      }`}
                    >
                      {deltaNilai > 0 ? '+' : ''}
                      {formatCurrency(deltaNilai)}
                    </p>
                    <p
                      className={`text-[10pt] font-medium ${
                        deltaNilai > 0
                          ? 'text-emerald-600'
                          : deltaNilai < 0
                          ? 'text-rose-600'
                          : 'text-muted-foreground'
                      }`}
                    >
                      ({deltaPct > 0 ? '+' : ''}
                      {deltaPct.toFixed(2)}%)
                    </p>
                  </CardContent>
                </Card>
              </div>
            );
          })()}

          <Card>
            <CardHeader className="pb-2">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="text-sm">Tambah Item BOQ (Format Designator)</CardTitle>
                  <CardDescription className="text-[10pt]">
                    Pilih Versi KHS dan Designator dari Master Data BOQ (439 item resmi).
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Label className="text-[10pt] whitespace-nowrap">Versi KHS:</Label>
                  <Select value={selectedKhsId} onValueChange={(v) => v && setSelectedKhsId(v)}>
                    <SelectTrigger className="h-8 w-40 text-[10pt]">
                      <SelectValue>
                        {masterBoqConfig.khsVersions.find((k) => k.id === selectedKhsId)?.name || 'Pilih KHS'}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {masterBoqConfig.khsVersions.map((k) => (
                        <SelectItem key={k.id} value={k.id} className="text-[10pt]">
                          {k.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-[1.4fr_100px_1fr_auto] gap-2 items-end">
                <div className="space-y-1">
                  <Label className="text-[10pt]">Designator</Label>
                  <Select value={selectedDesignator} onValueChange={(v) => v && setSelectedDesignator(v)}>
                    <SelectTrigger className="h-9 text-[10pt] w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="max-h-72">
                      {masterBoqConfig.items.map((m) => (
                        <SelectItem key={m.designator} value={m.designator} className="text-[10pt]">
                          {m.designator} ({m.satuan}){m.uraian ? ` — ${m.uraian}` : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-[10pt]">Awal</Label>
                  <Input
                    type="number"
                    min={0}
                    value={boqAwal}
                    onChange={(e) => setBoqAwal(Number(e.target.value || 0))}
                    className="h-9 text-[10pt]"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10pt]">Keterangan</Label>
                  <Input
                    placeholder="Catatan (opsional)"
                    value={boqNotes}
                    onChange={(e) => setBoqNotes(e.target.value)}
                    className="h-9 text-[10pt]"
                  />
                </div>
                <Button size="sm" className="h-9 gap-1.5" onClick={handleAddBoqItem}>
                  <Plus className="w-3.5 h-3.5" />
                  Tambah
                </Button>
              </div>
              <p className="mt-2 text-[9.5pt] text-muted-foreground">
                Nilai <strong>Survey</strong> diisi langsung pada tabel setelah designator ditambahkan;{' '}
                <strong>Tambah</strong> &amp; <strong>Kurang</strong> dihitung otomatis dari selisih Survey dan Awal.
              </p>
            </CardContent>
          </Card>

          <Table containerClassName="max-h-[55vh] overflow-auto">
            <TableHeader>
              <TableRow className="bg-muted/60">
                <TableHead className="text-[10pt]">Designator</TableHead>
                <TableHead className="text-[10pt] min-w-[200px]">Uraian</TableHead>
                <TableHead className="text-[10pt]">Satuan</TableHead>
                <TableHead className="text-[10pt] text-right">Awal</TableHead>
                <TableHead className="text-[10pt] text-right">Survey</TableHead>
                <TableHead className="text-[10pt] text-right">Tambah</TableHead>
                <TableHead className="text-[10pt] text-right">Kurang</TableHead>
                <TableHead className="text-[10pt] text-right">Qty Final</TableHead>
                <TableHead className="text-[10pt] text-right">Harga KHS</TableHead>
                <TableHead className="text-[10pt] text-right">Total KHS</TableHead>
                <TableHead className="text-[10pt] text-right">Nilai Material (BOM)</TableHead>
                <TableHead className="text-[10pt]">Keterangan</TableHead>
                <TableHead className="text-[10pt] w-12 text-center">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {boqSummary.rows.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="text-[10pt] font-semibold whitespace-nowrap">{item.designator}</TableCell>
                  <TableCell className="text-[10pt] min-w-[200px]">{item.uraian}</TableCell>
                  <TableCell className="text-[10pt] whitespace-nowrap">{item.satuan}</TableCell>
                  <TableCell className="text-[10pt] text-right">
                    <Input
                      type="number"
                      min={0}
                      value={item.awal}
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value || 0));
                        setBoqItems((prev) =>
                          prev.map((b) =>
                            b.id === item.id
                              ? {
                                  ...b,
                                  awal: val,
                                  tambah: Math.max(0, b.survey - val),
                                  kurang: Math.max(0, val - b.survey),
                                }
                              : b
                          )
                        );
                      }}
                      className="h-7 w-16 text-[10pt] text-right ml-auto"
                    />
                  </TableCell>
                  <TableCell className="text-[10pt] text-right">
                    <Input
                      type="number"
                      min={0}
                      value={item.survey}
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value || 0));
                        setBoqItems((prev) =>
                          prev.map((b) =>
                            b.id === item.id
                              ? {
                                  ...b,
                                  survey: val,
                                  tambah: Math.max(0, val - b.awal),
                                  kurang: Math.max(0, b.awal - val),
                                }
                              : b
                          )
                        );
                      }}
                      className="h-7 w-16 text-[10pt] text-right ml-auto"
                    />
                  </TableCell>
                  <TableCell className="text-[10pt] text-right tabular-nums whitespace-nowrap font-medium text-emerald-600">
                    {item.tambah}
                  </TableCell>
                  <TableCell className="text-[10pt] text-right tabular-nums whitespace-nowrap font-medium text-rose-600">
                    {item.kurang}
                  </TableCell>
                  <TableCell className="text-[10pt] text-right font-semibold whitespace-nowrap">
                    {item.qtyFinal}
                  </TableCell>
                  <TableCell className="text-[10pt] text-right whitespace-nowrap">
                    {formatCurrency(item.unitKhsPrice)}
                  </TableCell>
                  <TableCell className="text-[10pt] text-right font-semibold whitespace-nowrap">
                    {formatCurrency(item.lineKhsTotal)}
                  </TableCell>
                  <TableCell className="text-[10pt] text-right font-semibold text-primary whitespace-nowrap">
                    {formatCurrency(item.lineBomTotal)}
                  </TableCell>
                  <TableCell className="text-[10pt]">{item.keterangan}</TableCell>
                  <TableCell className="text-center">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive"
                      onClick={() => setBoqItems((prev) => prev.filter((b) => b.id !== item.id))}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {boqSummary.rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={12} className="text-center py-8 text-[10pt] text-muted-foreground">
                    Belum ada item BOQ pada LOP ini. Tambahkan designator dari form di atas.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>

          {/* Rekap Kebutuhan Material (BOM) */}
          {boqSummary.materialBreakdown.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Rekap Kebutuhan &amp; Nilai Material (BOM)</CardTitle>
                <CardDescription className="text-[10pt]">
                  Akumulasi seluruh material/aksesoris penyusun dari semua designator BOQ di atas.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-[10pt]">Nama Material</TableHead>
                      <TableHead className="text-[10pt]">Satuan</TableHead>
                      <TableHead className="text-[10pt] text-right">Total Qty</TableHead>
                      <TableHead className="text-[10pt] text-right">Harga Satuan</TableHead>
                      <TableHead className="text-[10pt] text-right">Total Nilai Material</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {boqSummary.materialBreakdown.map((m) => (
                      <TableRow key={`${m.materialName}-${m.unit}`}>
                        <TableCell className="text-[10pt] font-medium">{m.materialName}</TableCell>
                        <TableCell className="text-[10pt]">{m.unit}</TableCell>
                        <TableCell className="text-[10pt] text-right">{m.totalQty}</TableCell>
                        <TableCell className="text-[10pt] text-right">{formatCurrency(m.unitPrice)}</TableCell>
                        <TableCell className="text-[10pt] text-right font-semibold text-primary">
                          {formatCurrency(m.totalCost)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Tab 4: Berita Acara */}
        <TabsContent value="berita-acara" className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[10pt] text-muted-foreground">
              Daftar dokumen Berita Acara untuk LOP ini. Pilih jenis BA saat membuat untuk otomatis memuat templatenya.
            </p>
            <Button size="sm" className="gap-1.5 w-fit" onClick={() => setShowBaForm((v) => !v)}>
              <Plus className="w-3.5 h-3.5" />
              Create Berita Acara
            </Button>
          </div>

          {/* Checklist / Ringkasan Dokumen Berita Acara */}
          <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/30 p-3">
            <span className="text-[10pt] font-medium text-muted-foreground mr-1">
              Kelengkapan Dokumen:
            </span>
            {(['BA Survei', 'BA Aanwijzing', 'BA UT', 'BAST', 'BA Rekonsiliasi'] as BaDocumentType[]).map(
              (docType) => {
                const count = baRecords.filter(
                  (r) => (r.jenisBa || 'BA Survei') === docType
                ).length;
                return count > 0 ? (
                  <Badge key={docType} variant="default" className="gap-1 px-2.5 py-1">
                    {docType} ({count})
                  </Badge>
                ) : (
                  <Button
                    key={docType}
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 px-2.5 text-[9.5pt] gap-1"
                    onClick={() => {
                      setBaJenis(docType);
                      setShowBaForm(true);
                    }}
                  >
                    <Plus className="w-3 h-3" />
                    {docType}
                  </Button>
                );
              }
            )}
          </div>

          {showBaForm && (
            <Card>
              <CardHeader className="pb-2">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="text-sm">
                      Buat {baJenis} — Template Otomatis
                    </CardTitle>
                    <CardDescription className="text-[10pt]">
                      {baJenis === 'BA Survei'
                        ? 'Menggunakan template resmi Format BA Survei (TIF & MAI) beserta trace KML & Photo Evidence.'
                        : `Template standar untuk dokumen ${baJenis}.`}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Label className="text-[10pt] whitespace-nowrap">Jenis BA:</Label>
                    <Select
                      value={baJenis}
                      onValueChange={(v) => v && setBaJenis(v as BaDocumentType)}
                    >
                      <SelectTrigger className="h-8 w-44 text-[10pt]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="BA Survei">BA Survei</SelectItem>
                        <SelectItem value="BA Aanwijzing">BA Aanwijzing</SelectItem>
                        <SelectItem value="BA UT">BA UT (Uji Terima)</SelectItem>
                        <SelectItem value="BAST">BAST (Serah Terima)</SelectItem>
                        <SelectItem value="BA Rekonsiliasi">BA Rekonsiliasi</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateBaSurvei} className="space-y-4">
                  {/* Bagian 1: Identitas Dokumen & Pekerjaan */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <Label className="text-[10pt]">Nomor {baJenis}</Label>
                      <Input
                        placeholder={
                          baJenis === 'BA Survei'
                            ? 'Contoh: BA-SRV/MBB/2026/001'
                            : `Contoh: ${baJenis.replace(/\s+/g, '-').toUpperCase()}/MBB/2026/001`
                        }
                        value={baNomor}
                        onChange={(e) => setBaNomor(e.target.value)}
                        required
                        className="h-9 text-[10pt]"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10pt]">Tanggal Berita Acara</Label>
                      <Input
                        type="date"
                        value={baTanggal}
                        onChange={(e) => setBaTanggal(e.target.value)}
                        className="h-9 text-[10pt]"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10pt]">Status</Label>
                      <Select
                        value={baStatus}
                        onValueChange={(v) => setBaStatus(v as BaSurveiRecord['status'])}
                      >
                        <SelectTrigger className="h-9 text-[10pt]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Draft">Draft</SelectItem>
                          <SelectItem value="Submitted">Submitted</SelectItem>
                          <SelectItem value="Signed">Signed</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1 sm:col-span-2 lg:col-span-3">
                      <Label className="text-[10pt]">Pekerjaan</Label>
                      <Input
                        value={baPekerjaan}
                        onChange={(e) => setBaPekerjaan(e.target.value)}
                        className="h-9 text-[10pt]"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10pt]">TIF Area</Label>
                      <Input
                        value={baTifArea}
                        onChange={(e) => setBaTifArea(e.target.value)}
                        className="h-9 text-[10pt]"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10pt]">Regional</Label>
                      <Input
                        value={baRegional}
                        onChange={(e) => setBaRegional(e.target.value)}
                        className="h-9 text-[10pt]"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10pt]">Pelaksana</Label>
                      <Input
                        value={baPelaksana}
                        onChange={(e) => setBaPelaksana(e.target.value)}
                        className="h-9 text-[10pt]"
                      />
                    </div>
                  </div>

                  {/* Bagian 2: Periode & Rincian Survei */}
                  <div className="border-t pt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <Label className="text-[10pt]">Tanggal Mulai Survei</Label>
                      <Input
                        type="date"
                        value={baMulaiSurvei}
                        onChange={(e) => setBaMulaiSurvei(e.target.value)}
                        className="h-9 text-[10pt]"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10pt]">Tanggal Selesai Survei</Label>
                      <Input
                        type="date"
                        value={baSelesaiSurvei}
                        onChange={(e) => setBaSelesaiSurvei(e.target.value)}
                        className="h-9 text-[10pt]"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10pt]">Judul Rute / Catuan</Label>
                      <Input
                        placeholder="Contoh: MDX054 Catuan to MDX054"
                        value={baJudulRute}
                        onChange={(e) => setBaJudulRute(e.target.value)}
                        className="h-9 text-[10pt]"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10pt]">Panjang Alur</Label>
                      <Input
                        placeholder="Contoh: 250m"
                        value={baPanjangAlur}
                        onChange={(e) => setBaPanjangAlur(e.target.value)}
                        className="h-9 text-[10pt]"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10pt]">Kebutuhan Kabel</Label>
                      <Input
                        placeholder="Contoh: AC-OF-SM-ADSS-12D = 250m"
                        value={baKebutuhanKabel}
                        onChange={(e) => setBaKebutuhanKabel(e.target.value)}
                        className="h-9 text-[10pt]"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10pt]">Detil BOQ</Label>
                      <Input
                        value={baDetilBoqKet}
                        onChange={(e) => setBaDetilBoqKet(e.target.value)}
                        className="h-9 text-[10pt]"
                      />
                    </div>
                  </div>

                  {/* Bagian 3: Penandatangan */}
                  <div className="border-t pt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    <div className="space-y-1">
                      <Label className="text-[10pt]">Tempat &amp; Bulan TTD</Label>
                      <Input
                        placeholder="Medan, Oktober 2026"
                        value={baKotaTanggal}
                        onChange={(e) => setBaKotaTanggal(e.target.value)}
                        className="h-9 text-[10pt]"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10pt]">Nama PIC TIF</Label>
                      <Input
                        value={baTifSignerName}
                        onChange={(e) => setBaTifSignerName(e.target.value)}
                        className="h-9 text-[10pt]"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10pt]">NIK PIC TIF</Label>
                      <Input
                        value={baTifSignerId}
                        onChange={(e) => setBaTifSignerId(e.target.value)}
                        className="h-9 text-[10pt]"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10pt]">Nama PIC MAI</Label>
                      <Input
                        value={baMaiSignerName}
                        onChange={(e) => setBaMaiSignerName(e.target.value)}
                        className="h-9 text-[10pt]"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10pt]">Jabatan PIC MAI</Label>
                      <Input
                        value={baMaiSignerRole}
                        onChange={(e) => setBaMaiSignerRole(e.target.value)}
                        className="h-9 text-[10pt]"
                      />
                    </div>
                  </div>

                  {/* Bagian 4: Photo Evidence (maks 4) & Lampiran KML / Alat */}
                  <div className="border-t pt-3 space-y-3">
                    <div className="space-y-1.5">
                      <Label className="text-[10pt]">Photo Evidence (Maks. 4 Foto — Grid 2×2)</Label>
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-[10pt] hover:bg-muted">
                          <Upload className="w-3.5 h-3.5" />
                          Upload Foto
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            className="hidden"
                            onChange={handlePhotoUpload}
                          />
                        </label>
                        <span className="text-[9.5pt] text-muted-foreground">
                          {baPhotos.length}/4 foto terlampir
                        </span>
                      </div>
                      {baPhotos.length > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                          {baPhotos.map((src, idx) => (
                            <div key={idx} className="relative rounded border overflow-hidden h-24 bg-muted">
                              <img
                                src={src}
                                alt={`Evidence ${idx + 1}`}
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setBaPhotos((prev) => prev.filter((_, i) => i !== idx))
                                }
                                className="absolute top-1 right-1 rounded-full bg-black/65 p-0.5 text-white hover:bg-black"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <Label className="text-[10pt]">.KML Plan (Nama File / Link)</Label>
                        <div className="flex gap-1.5">
                          <Input
                            placeholder="route_plan.kml"
                            value={baKmlPlan}
                            onChange={(e) => setBaKmlPlan(e.target.value)}
                            className="h-9 text-[10pt]"
                          />
                          <label className="inline-flex cursor-pointer items-center justify-center rounded-md border px-2.5 h-9 hover:bg-muted shrink-0" title="Pilih file .kml">
                            <Upload className="w-3.5 h-3.5" />
                            <input
                              type="file"
                              accept=".kml"
                              className="hidden"
                              onChange={async (e) => {
                                const f = e.target.files?.[0];
                                if (!f) return;
                                setBaKmlPlan(f.name);
                                const text = await f.text();
                                const parsed = parseKmlText(text, f.name);
                                setBaKmlPlanData(parsed);
                                if (!baKmlSurveiData && parsed.totalDistanceMeters > 0) {
                                  setBaPanjangAlur(`${parsed.totalDistanceMeters}m`);
                                }
                              }}
                            />
                          </label>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[10pt]">.KML Survei (Nama File / Link)</Label>
                        <div className="flex gap-1.5">
                          <Input
                            placeholder="route_survei.kml"
                            value={baKmlSurvei}
                            onChange={(e) => setBaKmlSurvei(e.target.value)}
                            className="h-9 text-[10pt]"
                          />
                          <label className="inline-flex cursor-pointer items-center justify-center rounded-md border px-2.5 h-9 hover:bg-muted shrink-0" title="Pilih file .kml">
                            <Upload className="w-3.5 h-3.5" />
                            <input
                              type="file"
                              accept=".kml"
                              className="hidden"
                              onChange={async (e) => {
                                const f = e.target.files?.[0];
                                if (!f) return;
                                setBaKmlSurvei(f.name);
                                const text = await f.text();
                                const parsed = parseKmlText(text, f.name);
                                setBaKmlSurveiData(parsed);
                                if (parsed.totalDistanceMeters > 0) {
                                  setBaPanjangAlur(`${parsed.totalDistanceMeters}m`);
                                }
                              }}
                            />
                          </label>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[10pt]">Alat Survei</Label>
                        <Input
                          placeholder="Contoh: GPS Garmin, Meteran Laser, OTDR"
                          value={baAlatSurvei}
                          onChange={(e) => setBaAlatSurvei(e.target.value)}
                          className="h-9 text-[10pt]"
                        />
                      </div>
                    </div>

                    {(baKmlPlanData || baKmlSurveiData) && (
                      <div className="space-y-1.5 pt-1">
                        <Label className="text-[10pt]">Trace KML — Satellite View (Google Earth Style)</Label>
                        <KmlSatelliteMap
                          planKml={baKmlPlanData}
                          surveiKml={baKmlSurveiData}
                          heightClass="h-80"
                        />
                      </div>
                    )}

                    <div className="space-y-1">
                      <Label className="text-[10pt]">Catatan Tambahan (Opsional)</Label>
                      <Textarea
                        rows={2}
                        placeholder="Ringkasan hasil survei, kondisi rute, catatan lapangan..."
                        value={baCatatan}
                        onChange={(e) => setBaCatatan(e.target.value)}
                        className="text-[10pt]"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => setShowBaForm(false)}>
                      Batal
                    </Button>
                    <Button type="submit" size="sm">Simpan &amp; Lihat Dokumen BA</Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          <div className="space-y-2">
            {baRecords.length === 0 ? (
              <div className="rounded-lg border border-dashed p-8 text-center text-[10pt] text-muted-foreground">
                Belum ada dokumen Berita Acara untuk LOP ini. Klik &ldquo;Create Berita Acara&rdquo; atau pilih jenis BA di atas untuk langsung membuat dari templatenya.
              </div>
            ) : (
              baRecords.map((ba) => (
                <Card key={ba.id}>
                  <CardContent className="pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline">{ba.jenisBa || 'BA Survei'}</Badge>
                        <span className="text-sm font-semibold">{ba.nomorBa}</span>
                        <Badge variant="secondary">{ba.status}</Badge>
                        {ba.judulRute && (
                          <span className="text-[10pt] text-muted-foreground">· {ba.judulRute}</span>
                        )}
                      </div>
                      <p className="text-[10pt] text-muted-foreground">
                        Tanggal BA: {formatDateId(ba.tanggalSurvei)} · Area: {ba.tifArea || '-'} ({ba.regional || '-'}) · Panjang: {ba.panjangAlur || '-'}
                      </p>
                      {ba.catatan && ba.catatan !== '-' && (
                        <p className="text-[10pt]">{ba.catatan}</p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant={previewBa?.id === ba.id ? 'default' : 'outline'}
                        className="gap-1.5"
                        onClick={() => setPreviewBa(ba)}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Preview PDF
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1.5"
                        onClick={() => handleDownloadBaDocx(ba)}
                        disabled={isDownloadingDocx}
                      >
                        <Download className="w-3.5 h-3.5" />
                        DOCX
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1.5"
                        onClick={() => handleDownloadBaPdf(ba)}
                      >
                        <Download className="w-3.5 h-3.5" />
                        PDF
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>

          {/* Inline Preview PDF Langsung (Tanpa Pop-up) + Download DOCX / PDF */}
          {previewBa && (
            <Card>
              <CardHeader className="pb-2">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="text-base">
                      Preview PDF — {previewBa.jenisBa || 'BA Survei'} ({previewBa.nomorBa})
                    </CardTitle>
                    <CardDescription className="text-[10pt]">
                      Format &amp; layout sesuai template resmi Format BA Survei.docx.
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="gap-1.5"
                      onClick={() => handleDownloadBaDocx(previewBa)}
                      disabled={isDownloadingDocx}
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download .DOCX
                    </Button>
                    <Button
                      size="sm"
                      className="gap-1.5"
                      onClick={() => handleDownloadBaPdf(previewBa)}
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download .PDF
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setPreviewBa(null)}
                    >
                      Tutup
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {pdfPreviewUrl ? (
                  <iframe
                    src={pdfPreviewUrl}
                    title={`Preview PDF ${previewBa.nomorBa}`}
                    className="w-full h-[780px] rounded-md border bg-white"
                  />
                ) : (
                  <div className="h-[420px] rounded-md border bg-muted/30 flex items-center justify-center text-[10pt] text-muted-foreground">
                    Menyiapkan preview PDF...
                  </div>
                )}

                {(previewBa.kmlPlanData || previewBa.kmlSurveiData) && (
                  <div className="space-y-1.5">
                    <Label className="text-[10pt]">Trace KML — Satellite View</Label>
                    <KmlSatelliteMap
                      planKml={previewBa.kmlPlanData}
                      surveiKml={previewBa.kmlSurveiData}
                      heightClass="h-72"
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Tab 5: Log Perubahan */}
        <TabsContent value="logs" className="space-y-3">
          {logs.length === 0 ? (
            <div className="rounded-lg border border-dashed p-8 text-center text-[10pt] text-muted-foreground">
              Belum ada perubahan tercatat pada halaman detail LOP ini.
            </div>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="rounded-lg border p-3 text-[10pt] space-y-1 bg-card">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{log.fieldLabel}</span>
                  <span className="text-muted-foreground">{log.changedAt}</span>
                </div>
                <div className="text-muted-foreground">
                  <span className="line-through text-destructive/80">{log.oldValue}</span>
                  {' → '}
                  <span className="font-medium text-foreground">{log.newValue}</span>
                </div>
              </div>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
