'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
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
  FileCheck2,
  History,
  Info,
  Plus,
  Save,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
  DUMMY_BOQ_MASTER,
  INITIAL_DUMMY_MBB_DATA,
  LopBoqItem,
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
  const [boqItems, setBoqItems] = useState<LopBoqItem[]>([]);
  const [selectedDesignator, setSelectedDesignator] = useState<string>(
    DUMMY_BOQ_MASTER[0].designator
  );
  const [boqQty, setBoqQty] = useState<number>(1);
  const [boqNotes, setBoqNotes] = useState<string>('');

  // BA Survei state
  const [baRecords, setBaRecords] = useState<BaSurveiRecord[]>([]);
  const [showBaForm, setShowBaForm] = useState(false);
  const [baNomor, setBaNomor] = useState('');
  const [baTanggal, setBaTanggal] = useState('2026-10-20');
  const [baPelaksana, setBaPelaksana] = useState('');
  const [baCatatan, setBaCatatan] = useState('');
  const [baStatus, setBaStatus] = useState<BaSurveiRecord['status']>('Draft');

  // Change Log state
  const [logs, setLogs] = useState<ChangeLogEntry[]>([]);

  useEffect(() => {
    const loaded = loadMbbRows();
    setRows(loaded);
    const found = loaded.find((r) => r.id === lopId);
    if (found) {
      setDraftRow({ ...found });
      setWbsTasks(createDefaultWbsTasks(found));
      setBoqItems(createDefaultBoqItems(found.id));
      setBaPelaksana(found.picMai || '');
    }
  }, [lopId]);

  const currentRow = useMemo(
    () => rows.find((r) => r.id === lopId) || null,
    [rows, lopId]
  );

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

  const handleDeleteWbsTask = (id: string) => {
    setWbsTasks((prev) => prev.filter((t) => t.id !== id && t.parentId !== id));
  };

  const wbsSummary = useMemo(() => {
    const childrenMap = new Map<string, WbsTaskItem[]>();
    for (const item of wbsTasks) {
      if (item.parentId) {
        const list = childrenMap.get(item.parentId) || [];
        list.push(item);
        childrenMap.set(item.parentId, list);
      }
    }

    const resolved = wbsTasks.map((item) => {
      const kids = childrenMap.get(item.id) || [];
      const hasChildren = kids.length > 0;

      return {
        ...item,
        hasChildren,
        weight: Number(item.weight.toFixed(2)),
        actualWeight: Number(item.actualWeight.toFixed(2)),
        planDays: calcCalendarDays(item.planStart, item.planEnd),
        planWorkDays: calcWorkDays(item.planStart, item.planEnd),
        actualDays: calcCalendarDays(item.actualStart, item.actualEnd),
        actualWorkDays: calcWorkDays(item.actualStart, item.actualEnd),
      };
    });

    // Leaf tasks drive total weight, Kurva S, and totals (avoiding double counting parents)
    const leaves = resolved.filter((r) => !r.hasChildren);
    const totalWeight = Number(leaves.reduce((s, r) => s + r.weight, 0).toFixed(2));
    const totalActualWeight = Number(
      leaves.reduce((s, r) => s + r.actualWeight, 0).toFixed(2)
    );

    const dateSet = new Set<string>();
    for (const r of leaves) {
      if (r.planStart) dateSet.add(r.planStart);
      if (r.planEnd) dateSet.add(r.planEnd);
      if (r.actualStart) dateSet.add(r.actualStart);
      if (r.actualEnd) dateSet.add(r.actualEnd);
    }
    const sortedDates = Array.from(dateSet).sort();

    const chartData = sortedDates.map((dateStr) => {
      let cumPlan = 0;
      let cumActual = 0;
      const planWbs: string[] = [];
      const actualWbs: string[] = [];

      for (const r of leaves) {
        if (r.planEnd && r.planEnd <= dateStr) {
          cumPlan += r.weight;
          if (r.planEnd === dateStr) planWbs.push(`${r.wbsCode} ${r.task}`);
        }
        if (r.actualEnd && r.actualEnd <= dateStr) {
          cumActual += r.actualWeight;
          if (r.actualEnd === dateStr) actualWbs.push(`${r.wbsCode} ${r.task}`);
        }
      }

      const d = new Date(dateStr);
      const shortDate = Number.isNaN(d.getTime())
        ? dateStr
        : d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });

      return {
        date: dateStr,
        label: shortDate,
        fullDate: formatDateId(dateStr),
        planKumulatif: Number(cumPlan.toFixed(2)),
        actualKumulatif: Number(cumActual.toFixed(2)),
        planWbs,
        actualWbs,
      };
    });

    const timestamps = sortedDates
      .map((s) => new Date(s).getTime())
      .filter((t) => !Number.isNaN(t));
    const minTs = timestamps.length > 0 ? Math.min(...timestamps) : Date.now();
    const maxTs = timestamps.length > 0 ? Math.max(...timestamps) : minTs + 86400000;
    const span = Math.max(maxTs - minTs, 86400000);
    const midTs = minTs + span / 2;
    const toPct = (ts: number) => Math.max(0, Math.min(100, ((ts - minTs) / span) * 100));

    const rowsWithGantt = resolved.map((r) => {
      const ps = r.planStart ? new Date(r.planStart).getTime() : NaN;
      const pe = r.planEnd ? new Date(r.planEnd).getTime() : NaN;
      const as = r.actualStart ? new Date(r.actualStart).getTime() : NaN;
      const ae = r.actualEnd ? new Date(r.actualEnd).getTime() : NaN;

      const hasPlan = !Number.isNaN(ps) && !Number.isNaN(pe) && pe >= ps;
      const hasActual = !Number.isNaN(as) && !Number.isNaN(ae) && ae >= as;

      const planLeft = hasPlan ? toPct(ps) : 0;
      const planWidth = hasPlan ? Math.max(2.5, toPct(pe) - planLeft) : 0;
      const actualLeft = hasActual ? toPct(as) : 0;
      const actualWidth = hasActual ? Math.max(2.5, toPct(ae) - actualLeft) : 0;
      const isDelayed = hasPlan && hasActual && ae > pe;

      return {
        ...r,
        hasPlan,
        hasActual,
        planLeft,
        planWidth,
        actualLeft,
        actualWidth,
        isDelayed,
      };
    });

    return {
      totalWeight,
      totalActualWeight,
      chartData,
      rows: rowsWithGantt,
      minLabel: formatDateId(new Date(minTs).toISOString().slice(0, 10)),
      midLabel: formatDateId(new Date(midTs).toISOString().slice(0, 10)),
      maxLabel: formatDateId(new Date(maxTs).toISOString().slice(0, 10)),
    };
  }, [wbsTasks]);

  const handleAddBoqItem = () => {
    const master = DUMMY_BOQ_MASTER.find((m) => m.designator === selectedDesignator);
    if (!master || boqQty <= 0) return;
    const newItem: LopBoqItem = {
      id: `boq-${Date.now()}`,
      designator: master.designator,
      uraian: master.uraian,
      kategori: master.kategori,
      satuan: master.satuan,
      qty: boqQty,
      hargaSatuan: master.hargaSatuan,
      keterangan: boqNotes.trim() || '-',
    };
    setBoqItems((prev) => [...prev, newItem]);
    pushLog('BOQ Item', '-', `${newItem.designator} (${newItem.qty} ${newItem.satuan})`);
    setBoqQty(1);
    setBoqNotes('');
  };

  const handleCreateBaSurvei = (e: React.FormEvent) => {
    e.preventDefault();
    if (!baNomor.trim()) return;
    const record: BaSurveiRecord = {
      id: `ba-${Date.now()}`,
      nomorBa: baNomor.trim(),
      tanggalSurvei: baTanggal,
      pelaksana: baPelaksana.trim() || '-',
      catatan: baCatatan.trim() || '-',
      status: baStatus,
    };
    setBaRecords((prev) => [record, ...prev]);
    pushLog('BA Survei', '-', `${record.nomorBa} (${record.status})`);
    setBaNomor('');
    setBaCatatan('');
    setShowBaForm(false);
  };

  const totalBoqValue = useMemo(
    () => boqItems.reduce((acc, item) => acc + item.qty * item.hargaSatuan, 0),
    [boqItems]
  );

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
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{currentRow.region}</Badge>
            <Badge variant="outline">{currentRow.district} ({currentRow.sto})</Badge>
            <Badge variant="secondary">{currentRow.batch}</Badge>
            <Badge variant={currentRow.rfs === 'At Risk' ? 'destructive' : 'default'}>
              {currentRow.rfs}
            </Badge>
            <span className="text-[10pt] text-muted-foreground">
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
          <TabsTrigger value="ba-survei" className="gap-1.5">
            <FileCheck2 className="w-3.5 h-3.5" />
            BA Survei ({baRecords.length})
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
                    data={wbsSummary.chartData}
                    margin={{ top: 10, right: 20, left: 0, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || payload.length === 0) return null;
                        const rowData = payload[0].payload;
                        return (
                          <div className="rounded-lg border bg-popover p-2.5 text-[10pt] shadow-md space-y-1 max-w-xs">
                            <p className="font-semibold">{rowData.fullDate}</p>
                            <p className="text-blue-600 font-medium">
                              Plan Kumulatif: {rowData.planKumulatif}%
                            </p>
                            <p className="text-emerald-600 font-medium">
                              Aktual Kumulatif: {rowData.actualKumulatif}%
                            </p>
                            {rowData.planWbs?.length > 0 && (
                              <p className="text-muted-foreground">
                                Target Plan: {rowData.planWbs.join(', ')}
                              </p>
                            )}
                            {rowData.actualWbs?.length > 0 && (
                              <p className="text-muted-foreground">
                                Realisasi: {rowData.actualWbs.join(', ')}
                              </p>
                            )}
                          </div>
                        );
                      }}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="planKumulatif"
                      name="Plan Kumulatif (%)"
                      stroke="#2563eb"
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="actualKumulatif"
                      name="Aktual Kumulatif (%)"
                      stroke="#16a34a"
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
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
                    <TableHead colSpan={7} className="text-center text-[10pt] font-bold border-r bg-blue-50/70 dark:bg-blue-950/30">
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
                    <TableHead className="text-[10pt] whitespace-nowrap">WBS</TableHead>
                    <TableHead className="text-[10pt] whitespace-nowrap min-w-[210px]">Task</TableHead>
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
                        <TableCell className="text-[10pt] whitespace-nowrap">
                          <Input
                            value={r.wbsCode}
                            onChange={(e) => handleUpdateWbsTask(r.id, 'wbsCode', e.target.value)}
                            className={`h-7 w-14 text-[10pt] ${isParent ? 'font-semibold' : 'ml-3'}`}
                          />
                        </TableCell>
                        <TableCell className="text-[10pt]">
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
                        <TableCell className="border-r min-w-[200px]">
                          <div className="space-y-1">
                            <div
                              className="relative h-2.5 rounded bg-muted/60 overflow-hidden"
                              title={`Baseline: ${formatDateId(r.planStart)} - ${formatDateId(r.planEnd)}`}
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
                              title={`Aktual: ${formatDateId(r.actualStart)} - ${formatDateId(r.actualEnd)}`}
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
                      <CardTitle className="text-base">Gantt Chart — Timeline Pekerjaan</CardTitle>
                      <CardDescription className="text-[10pt]">
                        Perbandingan rentang waktu Baseline vs Aktual untuk Parent &amp; Child WBS.
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-3 text-[10pt]">
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 h-2.5 rounded-sm bg-blue-600 inline-block" /> Baseline
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 h-2.5 rounded-sm bg-emerald-600 inline-block" /> Aktual (On Time)
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 h-2.5 rounded-sm bg-amber-500 inline-block" /> Aktual (Mundur)
                      </span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="grid grid-cols-[240px_1fr] gap-3 items-center pb-1 border-b text-[10pt] text-muted-foreground font-medium">
                    <span>WBS / Task</span>
                    <div className="flex justify-between">
                      <span>{wbsSummary.minLabel}</span>
                      <span>{wbsSummary.midLabel}</span>
                      <span>{wbsSummary.maxLabel}</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {wbsSummary.rows.map((g) => (
                      <div
                        key={g.id}
                        className="grid grid-cols-[240px_1fr] gap-3 items-center text-[10pt]"
                      >
                        <div
                          className={`truncate ${g.parentId === null ? 'font-semibold' : 'pl-4 text-muted-foreground'}`}
                          title={`${g.wbsCode} ${g.task}`}
                        >
                          {g.wbsCode} {g.task} ({g.weight}%)
                        </div>
                        <div className="space-y-1">
                          <div
                            className="relative h-3 rounded bg-muted/60 overflow-hidden"
                            title={`Baseline: ${formatDateId(g.planStart)} - ${formatDateId(g.planEnd)} (${g.planDays}d / ${g.planWorkDays}wd)`}
                          >
                            {g.hasPlan && (
                              <div
                                className="absolute top-0 bottom-0 rounded bg-blue-600/85"
                                style={{ left: `${g.planLeft}%`, width: `${g.planWidth}%` }}
                              />
                            )}
                          </div>
                          <div
                            className="relative h-3 rounded bg-muted/60 overflow-hidden"
                            title={`Aktual: ${formatDateId(g.actualStart)} - ${formatDateId(g.actualEnd)} (${g.actualDays}d / ${g.actualWorkDays}wd)`}
                          >
                            {g.hasActual && (
                              <div
                                className={`absolute top-0 bottom-0 rounded ${
                                  g.isDelayed ? 'bg-amber-500' : 'bg-emerald-600'
                                }`}
                                style={{ left: `${g.actualLeft}%`, width: `${g.actualWidth}%` }}
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </TabsContent>

        {/* Tab 3: List BOQ */}
        <TabsContent value="boq" className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Card>
              <CardContent className="pt-4">
                <p className="text-[10pt] text-muted-foreground">Total Item BOQ</p>
                <p className="text-lg font-bold">{boqItems.length} Item</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <p className="text-[10pt] text-muted-foreground">Total Nilai BOQ</p>
                <p className="text-lg font-bold">{formatCurrency(totalBoqValue)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <p className="text-[10pt] text-muted-foreground">Nilai Awal LOP</p>
                <p className="text-lg font-bold">{formatCurrency(currentRow.nilaiAwal)}</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Tambah Item BOQ dari Master Designator</CardTitle>
              <CardDescription className="text-[10pt]">
                Nantinya daftar designator ini di-GET langsung dari sheet Master Data BOQ.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-[1fr_110px_1fr_auto] gap-2 items-end">
                <div className="space-y-1">
                  <Label className="text-[10pt]">Designator / Uraian</Label>
                  <Select value={selectedDesignator} onValueChange={(v) => v && setSelectedDesignator(v)}>
                    <SelectTrigger className="h-9 text-[10pt] w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DUMMY_BOQ_MASTER.map((m) => (
                        <SelectItem key={m.designator} value={m.designator} className="text-[10pt]">
                          {m.designator} — {m.uraian}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-[10pt]">Qty</Label>
                  <Input
                    type="number"
                    min={1}
                    value={boqQty}
                    onChange={(e) => setBoqQty(Number(e.target.value || 0))}
                    className="h-9 text-[10pt]"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10pt]">Keterangan</Label>
                  <Input
                    placeholder="Catatan item (opsional)"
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
            </CardContent>
          </Card>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[10pt]">Designator</TableHead>
                <TableHead className="text-[10pt]">Uraian</TableHead>
                <TableHead className="text-[10pt]">Kategori</TableHead>
                <TableHead className="text-[10pt]">Satuan</TableHead>
                <TableHead className="text-[10pt] text-right">Qty</TableHead>
                <TableHead className="text-[10pt] text-right">Harga Satuan</TableHead>
                <TableHead className="text-[10pt] text-right">Total</TableHead>
                <TableHead className="text-[10pt]">Keterangan</TableHead>
                <TableHead className="text-[10pt] w-12 text-center">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {boqItems.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="text-[10pt] font-semibold whitespace-nowrap">{item.designator}</TableCell>
                  <TableCell className="text-[10pt]">{item.uraian}</TableCell>
                  <TableCell className="text-[10pt] whitespace-nowrap">{item.kategori}</TableCell>
                  <TableCell className="text-[10pt] whitespace-nowrap">{item.satuan}</TableCell>
                  <TableCell className="text-[10pt] text-right">
                    <Input
                      type="number"
                      min={0}
                      value={item.qty}
                      onChange={(e) => {
                        const qty = Math.max(0, Number(e.target.value || 0));
                        setBoqItems((prev) =>
                          prev.map((b) => (b.id === item.id ? { ...b, qty } : b))
                        );
                      }}
                      className="h-7 w-20 text-[10pt] text-right ml-auto"
                    />
                  </TableCell>
                  <TableCell className="text-[10pt] text-right whitespace-nowrap">
                    {formatCurrency(item.hargaSatuan)}
                  </TableCell>
                  <TableCell className="text-[10pt] text-right font-semibold whitespace-nowrap">
                    {formatCurrency(item.qty * item.hargaSatuan)}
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
              {boqItems.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-[10pt] text-muted-foreground">
                    Belum ada item BOQ pada LOP ini. Tambahkan item dari form di atas.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TabsContent>

        {/* Tab 4: BA Survei */}
        <TabsContent value="ba-survei" className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[10pt] text-muted-foreground">
              Kerangka awal pembuatan BA Survei (format resmi menyusul).
            </p>
            <Button size="sm" className="gap-1.5 w-fit" onClick={() => setShowBaForm((v) => !v)}>
              <Plus className="w-3.5 h-3.5" />
              Create BA Survei
            </Button>
          </div>

          {showBaForm && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Form BA Survei (Draft Kerangka)</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateBaSurvei} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-[10pt]">Nomor BA Survei</Label>
                      <Input
                        placeholder="Contoh: BA-SRV/MBB/2026/001"
                        value={baNomor}
                        onChange={(e) => setBaNomor(e.target.value)}
                        required
                        className="h-9 text-[10pt]"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10pt]">Tanggal Survei</Label>
                      <Input
                        type="date"
                        value={baTanggal}
                        onChange={(e) => setBaTanggal(e.target.value)}
                        className="h-9 text-[10pt]"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10pt]">Pelaksana / PIC</Label>
                      <Input
                        value={baPelaksana}
                        onChange={(e) => setBaPelaksana(e.target.value)}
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
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10pt]">Catatan / Temuan Lapangan</Label>
                    <Textarea
                      rows={3}
                      placeholder="Ringkasan hasil survei, kondisi rute, kebutuhan tiang/kabel..."
                      value={baCatatan}
                      onChange={(e) => setBaCatatan(e.target.value)}
                      className="text-[10pt]"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => setShowBaForm(false)}>
                      Batal
                    </Button>
                    <Button type="submit" size="sm">Simpan BA Survei</Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          <div className="space-y-2">
            {baRecords.length === 0 ? (
              <div className="rounded-lg border border-dashed p-8 text-center text-[10pt] text-muted-foreground">
                Belum ada BA Survei yang dibuat untuk LOP ini. Klik &ldquo;Create BA Survei&rdquo; untuk membuat draft.
              </div>
            ) : (
              baRecords.map((ba) => (
                <Card key={ba.id}>
                  <CardContent className="pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold">{ba.nomorBa}</span>
                        <Badge variant="secondary">{ba.status}</Badge>
                      </div>
                      <p className="text-[10pt] text-muted-foreground">
                        Tanggal: {formatDateId(ba.tanggalSurvei)} · PIC: {ba.pelaksana}
                      </p>
                      <p className="text-[10pt]">{ba.catatan}</p>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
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
