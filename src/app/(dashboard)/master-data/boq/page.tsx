'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Layers,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import { formatCurrency } from '@/lib/dummy-mbb';
import {
  BoqMasterItem,
  DesignatorMaterialComponent,
  MasterBoqConfig,
  calcDesignatorMaterialCost,
  createInitialMasterBoqConfig,
  loadMasterBoqConfig,
  saveMasterBoqConfig,
} from '@/lib/master-boq';

const PAGE_SIZE = 25;

export default function MasterDataBoqPage() {
  const [config, setConfig] = useState<MasterBoqConfig>(() => createInitialMasterBoqConfig());
  const [activeKhsId, setActiveKhsId] = useState<string>('khs-a');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  // Add KHS Version
  const [newKhsName, setNewKhsName] = useState('');

  // Add Designator
  const [showAddDesignator, setShowAddDesignator] = useState(false);
  const [newDesignator, setNewDesignator] = useState('');
  const [newSatuan, setNewSatuan] = useState('meter');
  const [newUraian, setNewUraian] = useState('');

  // BOM Material Modal
  const [bomModalDesignator, setBomModalDesignator] = useState<string | null>(null);
  const [matName, setMatName] = useState('');
  const [matUnit, setMatUnit] = useState('PCS');
  const [matQty, setMatQty] = useState<number>(1);
  const [matPrice, setMatPrice] = useState<number>(0);

  useEffect(() => {
    const loaded = loadMasterBoqConfig();
    setConfig(loaded);
    if (loaded.khsVersions.length > 0) {
      setActiveKhsId(loaded.khsVersions[0].id);
    }
  }, []);

  const updateConfig = (updater: (prev: MasterBoqConfig) => MasterBoqConfig) => {
    setConfig((prev) => {
      const next = updater(prev);
      saveMasterBoqConfig(next);
      return next;
    });
  };

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return config.items;
    return config.items.filter(
      (i) =>
        i.designator.toLowerCase().includes(q) ||
        i.satuan.toLowerCase().includes(q) ||
        i.uraian.toLowerCase().includes(q)
    );
  }, [config.items, search]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredItems.slice(start, start + PAGE_SIZE);
  }, [filteredItems, safePage]);

  const activeKhs = config.khsVersions.find((k) => k.id === activeKhsId) || config.khsVersions[0];

  const bomItem = useMemo(
    () => config.items.find((i) => i.designator === bomModalDesignator) || null,
    [config.items, bomModalDesignator]
  );

  const handleAddKhs = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newKhsName.trim();
    if (!trimmed) return;
    const id = `khs-${Date.now()}`;
    updateConfig((prev) => ({
      ...prev,
      khsVersions: [...prev.khsVersions, { id, name: trimmed }],
    }));
    setActiveKhsId(id);
    setNewKhsName('');
  };

  const handleUpdatePrice = (
    designator: string,
    field: 'material' | 'jasa',
    value: number
  ) => {
    updateConfig((prev) => ({
      ...prev,
      items: prev.items.map((item) => {
        if (item.designator !== designator) return item;
        const current = item.prices[activeKhsId] || { material: 0, jasa: 0 };
        return {
          ...item,
          prices: {
            ...item.prices,
            [activeKhsId]: {
              ...current,
              [field]: Math.max(0, Number(value) || 0),
            },
          },
        };
      }),
    }));
  };

  const handleUpdateUraian = (designator: string, uraian: string) => {
    updateConfig((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.designator === designator ? { ...item, uraian } : item
      ),
    }));
  };

  const handleAddDesignator = (e: React.FormEvent) => {
    e.preventDefault();
    const code = newDesignator.trim();
    if (!code) return;
    if (config.items.some((i) => i.designator.toLowerCase() === code.toLowerCase())) return;
    const newItem: BoqMasterItem = {
      designator: code,
      satuan: newSatuan.trim() || 'unit',
      uraian: newUraian.trim(),
      prices: {},
      materials: [],
    };
    updateConfig((prev) => ({
      ...prev,
      items: [newItem, ...prev.items],
    }));
    setNewDesignator('');
    setNewUraian('');
    setShowAddDesignator(false);
    setPage(1);
  };

  const handleAddBomMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bomItem || !matName.trim() || matQty <= 0) return;
    const comp: DesignatorMaterialComponent = {
      id: `mat-${Date.now()}`,
      materialName: matName.trim(),
      unit: matUnit.trim() || 'PCS',
      qtyPerDesignator: Number(matQty) || 0,
      unitPrice: Number(matPrice) || 0,
    };
    updateConfig((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.designator === bomItem.designator
          ? { ...item, materials: [...(item.materials || []), comp] }
          : item
      ),
    }));
    setMatName('');
    setMatQty(1);
    setMatPrice(0);
  };

  const handleRemoveBomMaterial = (designator: string, matId: string) => {
    updateConfig((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.designator === designator
          ? { ...item, materials: (item.materials || []).filter((m) => m.id !== matId) }
          : item
      ),
    }));
  };

  return (
    <div className="space-y-4 text-[10pt] font-sans">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <ClipboardList className="w-6 h-6 text-primary" />
            Master Data — BOQ &amp; Designator
          </h1>
          <p className="text-[10pt] text-muted-foreground">
            {config.items.length} Designator resmi dari Format Designator.xlsx dengan dukungan Multi-KHS dan Komposisi Material (BOM).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-8 text-[10pt] gap-1"
            onClick={() => setShowAddDesignator((v) => !v)}
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Designator
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-8 text-[10pt] gap-1"
            onClick={() => {
              const reset = createInitialMasterBoqConfig();
              updateConfig(() => reset);
              setActiveKhsId(reset.khsVersions[0].id);
            }}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Default
          </Button>
        </div>
      </div>

      {/* Manajemen Versi KHS */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Versi KHS (Kontrak Harga Satuan)</CardTitle>
          <CardDescription className="text-[10pt]">
            Pilih versi KHS yang ingin diisi harganya, atau tambah versi KHS baru (KHS A / B / C, dst.).
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Label className="text-[10pt]">KHS Aktif:</Label>
            <Select value={activeKhsId} onValueChange={(v) => v && setActiveKhsId(v)}>
              <SelectTrigger className="h-8 w-48 text-[10pt]">
                <SelectValue>{activeKhs?.name || 'Pilih KHS'}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {config.khsVersions.map((k) => (
                  <SelectItem key={k.id} value={k.id} className="text-[10pt]">
                    {k.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Badge variant="secondary" className="text-[10pt]">
              {config.khsVersions.length} Versi KHS
            </Badge>
          </div>

          <form onSubmit={handleAddKhs} className="flex items-center gap-2">
            <Input
              placeholder="Nama KHS baru (mis. KHS D 2027)"
              value={newKhsName}
              onChange={(e) => setNewKhsName(e.target.value)}
              className="h-8 w-56 text-[10pt]"
            />
            <Button type="submit" size="sm" className="h-8 text-[10pt] gap-1">
              <Plus className="w-3.5 h-3.5" />
              Tambah KHS
            </Button>
          </form>
        </CardContent>
      </Card>

      {showAddDesignator && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Tambah Designator Baru</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddDesignator} className="grid grid-cols-1 sm:grid-cols-[200px_110px_1fr_auto] gap-2 items-end">
              <div className="space-y-1">
                <Label className="text-[10pt]">Designator</Label>
                <Input
                  placeholder="Kode Designator"
                  value={newDesignator}
                  onChange={(e) => setNewDesignator(e.target.value)}
                  required
                  className="h-8 text-[10pt]"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[10pt]">Satuan</Label>
                <Input
                  value={newSatuan}
                  onChange={(e) => setNewSatuan(e.target.value)}
                  className="h-8 text-[10pt]"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[10pt]">Uraian (Opsional)</Label>
                <Input
                  placeholder="Deskripsi pekerjaan / material"
                  value={newUraian}
                  onChange={(e) => setNewUraian(e.target.value)}
                  className="h-8 text-[10pt]"
                />
              </div>
              <Button type="submit" size="sm" className="h-8 text-[10pt]">
                Simpan
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Search & Pagination bar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-muted-foreground absolute left-2.5 top-2" />
          <Input
            placeholder="Cari Designator, Satuan, atau Uraian..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-8 h-8 text-[10pt]"
          />
        </div>
        <div className="flex items-center gap-2 text-[10pt]">
          <span className="text-muted-foreground">
            Menampilkan {filteredItems.length} designator · Hal {safePage} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Table */}
      <Table containerClassName="max-h-[65vh] overflow-auto">
        <TableHeader>
          <TableRow className="bg-muted/60">
            <TableHead className="text-[10pt] w-12">No</TableHead>
            <TableHead className="text-[10pt] min-w-[220px]">Designator</TableHead>
            <TableHead className="text-[10pt] w-24">Satuan</TableHead>
            <TableHead className="text-[10pt] min-w-[220px]">Uraian (Opsional)</TableHead>
            <TableHead className="text-[10pt] text-right min-w-[140px]">
              Harga Material ({activeKhs?.name})
            </TableHead>
            <TableHead className="text-[10pt] text-right min-w-[140px]">
              Harga Jasa ({activeKhs?.name})
            </TableHead>
            <TableHead className="text-[10pt] text-right min-w-[140px]">
              Total KHS
            </TableHead>
            <TableHead className="text-[10pt] min-w-[210px]">
              Komposisi Material (BOM)
            </TableHead>
            <TableHead className="text-[10pt] w-14 text-center">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {paginatedItems.map((item, idx) => {
            const price = item.prices[activeKhsId] || { material: 0, jasa: 0 };
            const totalKhs = price.material + price.jasa;
            const bomCost = calcDesignatorMaterialCost(item);
            const matCount = (item.materials || []).length;
            return (
              <TableRow key={item.designator}>
                <TableCell className="text-[10pt] text-muted-foreground">
                  {(safePage - 1) * PAGE_SIZE + idx + 1}
                </TableCell>
                <TableCell className="text-[10pt] font-semibold whitespace-nowrap">
                  {item.designator}
                </TableCell>
                <TableCell className="text-[10pt] whitespace-nowrap">{item.satuan}</TableCell>
                <TableCell className="text-[10pt]">
                  <Input
                    placeholder="Isi uraian..."
                    value={item.uraian}
                    onChange={(e) => handleUpdateUraian(item.designator, e.target.value)}
                    className="h-7 text-[10pt]"
                  />
                </TableCell>
                <TableCell className="text-[10pt] text-right">
                  <Input
                    type="number"
                    min={0}
                    value={price.material}
                    onChange={(e) =>
                      handleUpdatePrice(item.designator, 'material', Number(e.target.value))
                    }
                    className="h-7 w-32 text-[10pt] text-right ml-auto"
                  />
                </TableCell>
                <TableCell className="text-[10pt] text-right">
                  <Input
                    type="number"
                    min={0}
                    value={price.jasa}
                    onChange={(e) =>
                      handleUpdatePrice(item.designator, 'jasa', Number(e.target.value))
                    }
                    className="h-7 w-32 text-[10pt] text-right ml-auto"
                  />
                </TableCell>
                <TableCell className="text-[10pt] text-right font-semibold whitespace-nowrap">
                  {formatCurrency(totalKhs)}
                </TableCell>
                <TableCell className="text-[10pt] whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 text-[10pt] gap-1"
                      onClick={() => setBomModalDesignator(item.designator)}
                    >
                      <Layers className="w-3 h-3" />
                      Atur ({matCount})
                    </Button>
                    {bomCost > 0 && (
                      <span className="text-muted-foreground">{formatCurrency(bomCost)}</span>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-center">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-destructive"
                    onClick={() =>
                      updateConfig((prev) => ({
                        ...prev,
                        items: prev.items.filter((i) => i.designator !== item.designator),
                      }))
                    }
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      {/* Dialog Komposisi Material / Aksesoris per Designator */}
      <Dialog
        open={!!bomItem}
        onOpenChange={(open) => !open && setBomModalDesignator(null)}
      >
        <DialogContent className="w-[95vw] sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Komposisi Material / Aksesoris (BOM)</DialogTitle>
            <DialogDescription className="text-[10pt]">
              Designator: <strong>{bomItem?.designator}</strong> ({bomItem?.satuan}) — Rincian material penyusun per 1 {bomItem?.satuan}.
            </DialogDescription>
          </DialogHeader>

          {bomItem && (
            <div className="space-y-4 py-2 text-[10pt]">
              <form
                onSubmit={handleAddBomMaterial}
                className="grid grid-cols-1 sm:grid-cols-[1fr_80px_90px_130px_auto] gap-2 items-end"
              >
                <div className="space-y-1">
                  <Label className="text-[10pt]">Nama Material / Aksesoris</Label>
                  <Input
                    placeholder="Contoh: Clamp / Bracket / Bolt"
                    value={matName}
                    onChange={(e) => setMatName(e.target.value)}
                    required
                    className="h-8 text-[10pt]"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10pt]">Satuan</Label>
                  <Input
                    value={matUnit}
                    onChange={(e) => setMatUnit(e.target.value)}
                    className="h-8 text-[10pt]"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10pt]">Qty</Label>
                  <Input
                    type="number"
                    min={0.01}
                    step="any"
                    value={matQty}
                    onChange={(e) => setMatQty(Number(e.target.value || 0))}
                    className="h-8 text-[10pt]"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10pt]">Harga Material</Label>
                  <Input
                    type="number"
                    min={0}
                    value={matPrice}
                    onChange={(e) => setMatPrice(Number(e.target.value || 0))}
                    className="h-8 text-[10pt]"
                  />
                </div>
                <Button type="submit" size="sm" className="h-8 text-[10pt] gap-1">
                  <Plus className="w-3.5 h-3.5" />
                  Tambah
                </Button>
              </form>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-[10pt]">Material</TableHead>
                    <TableHead className="text-[10pt]">Satuan</TableHead>
                    <TableHead className="text-[10pt] text-right">Qty / 1 Designator</TableHead>
                    <TableHead className="text-[10pt] text-right">Harga Satuan</TableHead>
                    <TableHead className="text-[10pt] text-right">Subtotal</TableHead>
                    <TableHead className="text-[10pt] w-12 text-center">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(bomItem.materials || []).map((m) => (
                    <TableRow key={m.id}>
                      <TableCell className="text-[10pt] font-medium">{m.materialName}</TableCell>
                      <TableCell className="text-[10pt]">{m.unit}</TableCell>
                      <TableCell className="text-[10pt] text-right">{m.qtyPerDesignator}</TableCell>
                      <TableCell className="text-[10pt] text-right">
                        {formatCurrency(m.unitPrice)}
                      </TableCell>
                      <TableCell className="text-[10pt] text-right font-semibold">
                        {formatCurrency(m.qtyPerDesignator * m.unitPrice)}
                      </TableCell>
                      <TableCell className="text-center">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive"
                          onClick={() => handleRemoveBomMaterial(bomItem.designator, m.id)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {(bomItem.materials || []).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-6 text-muted-foreground">
                        Belum ada komposisi material untuk designator ini.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>

              <div className="flex justify-end border-t pt-2 font-semibold">
                Total Nilai Material per 1 {bomItem.satuan}:{' '}
                <span className="ml-2 text-primary">
                  {formatCurrency(calcDesignatorMaterialCost(bomItem))}
                </span>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" className="text-[10pt]" onClick={() => setBomModalDesignator(null)}>
              Tutup
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
