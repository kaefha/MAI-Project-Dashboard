'use client';

import React, { useEffect, useState } from 'react';
import { FileSpreadsheet, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DEFAULT_KHS_VERSIONS,
  MasterBoqConfig,
  createInitialMasterBoqConfig,
  loadMasterBoqConfig,
  saveMasterBoqConfig,
} from '@/lib/master-boq';

export default function MasterDataKhsPage() {
  const [config, setConfig] = useState<MasterBoqConfig>(() => createInitialMasterBoqConfig());
  const [newId, setNewId] = useState('');
  const [newName, setNewName] = useState('');

  // Pop-up edit state
  const [editingOriginalId, setEditingOriginalId] = useState<string | null>(null);
  const [editingIdDraft, setEditingIdDraft] = useState('');
  const [editingNameDraft, setEditingNameDraft] = useState('');
  const [editError, setEditError] = useState('');

  useEffect(() => {
    setConfig(loadMasterBoqConfig());
  }, []);

  const updateConfig = (updater: (prev: MasterBoqConfig) => MasterBoqConfig) => {
    setConfig((prev) => {
      const next = updater(prev);
      saveMasterBoqConfig(next);
      return next;
    });
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    if (!trimmedName) return;
    const rawId = newId.trim() || trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const finalId = config.khsVersions.some((k) => k.id === rawId)
      ? `${rawId}-${Date.now()}`
      : rawId;
    updateConfig((prev) => ({
      ...prev,
      khsVersions: [...prev.khsVersions, { id: finalId, name: trimmedName }],
    }));
    setNewId('');
    setNewName('');
  };

  const openEditModal = (id: string, name: string) => {
    setEditingOriginalId(id);
    setEditingIdDraft(id);
    setEditingNameDraft(name);
    setEditError('');
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOriginalId) return;
    const trimmedName = editingNameDraft.trim();
    const trimmedId = editingIdDraft.trim();

    if (!trimmedId || !trimmedName) {
      setEditError('Kode ID dan Nama Versi KHS wajib diisi.');
      return;
    }
    if (
      trimmedId !== editingOriginalId &&
      config.khsVersions.some((k) => k.id === trimmedId)
    ) {
      setEditError(`Kode ID "${trimmedId}" sudah digunakan.`);
      return;
    }

    updateConfig((prev) => ({
      ...prev,
      khsVersions: prev.khsVersions.map((k) =>
        k.id === editingOriginalId ? { id: trimmedId, name: trimmedName } : k
      ),
      items:
        trimmedId === editingOriginalId
          ? prev.items
          : prev.items.map((item) => {
              const nextPrices = { ...item.prices };
              if (nextPrices[editingOriginalId]) {
                nextPrices[trimmedId] = nextPrices[editingOriginalId];
                delete nextPrices[editingOriginalId];
              }
              return { ...item, prices: nextPrices };
            }),
    }));
    setEditingOriginalId(null);
  };

  const handleDelete = (id: string) => {
    if (config.khsVersions.length <= 1) return;
    updateConfig((prev) => ({
      ...prev,
      khsVersions: prev.khsVersions.filter((k) => k.id !== id),
    }));
  };

  const handleReset = () => {
    updateConfig((prev) => ({
      ...prev,
      khsVersions: DEFAULT_KHS_VERSIONS,
    }));
  };

  return (
    <div className="space-y-4 text-[10pt] font-sans">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <FileSpreadsheet className="w-6 h-6 text-primary" />
            Master Data — Versi KHS
          </h1>
          <p className="text-[10pt] text-muted-foreground">
            Kelola daftar Kontrak Harga Satuan (KHS A, KHS B, KHS C, dst.) untuk Master BOQ dan LOP.
          </p>
        </div>
        <Button variant="outline" size="sm" className="h-8 text-[10pt] gap-1.5 w-fit" onClick={handleReset}>
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Default
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Daftar Versi KHS</CardTitle>
          <CardDescription className="text-[10pt]">
            Versi KHS yang ditambahkan di sini otomatis muncul sebagai pilihan dropdown di Master BOQ dan tab List BOQ LOP.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-[200px_1fr_auto] gap-2">
            <Input
              placeholder="Kode ID (opsional, mis. khs-d)"
              value={newId}
              onChange={(e) => setNewId(e.target.value)}
              className="h-9 text-[10pt]"
            />
            <Input
              placeholder="Tambah Versi KHS baru (mis. KHS Telkom 2027)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              required
              className="h-9 text-[10pt]"
            />
            <Button type="submit" size="sm" className="h-9 text-[10pt] gap-1.5 shrink-0">
              <Plus className="w-3.5 h-3.5" />
              Tambah
            </Button>
          </form>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12 text-[10pt]">No</TableHead>
                <TableHead className="text-[10pt]">Nama Versi KHS</TableHead>
                <TableHead className="text-[10pt]">Kode ID</TableHead>
                <TableHead className="w-28 text-center text-[10pt]">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {config.khsVersions.map((khs, idx) => (
                <TableRow key={khs.id}>
                  <TableCell className="text-[10pt] text-muted-foreground">{idx + 1}</TableCell>
                  <TableCell className="text-[10pt] font-semibold">{khs.name}</TableCell>
                  <TableCell className="text-[10pt] text-muted-foreground">{khs.id}</TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => openEditModal(khs.id, khs.name)}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive"
                        disabled={config.khsVersions.length <= 1}
                        onClick={() => handleDelete(khs.id)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Pop-up Edit Versi KHS */}
      <Dialog
        open={!!editingOriginalId}
        onOpenChange={(open) => !open && setEditingOriginalId(null)}
      >
        <DialogContent className="w-[95vw] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Versi KHS</DialogTitle>
            <DialogDescription className="text-[10pt]">
              Ubah Kode ID atau Nama Versi KHS. Perubahan Kode ID otomatis menyinkronkan harga BOQ terkait.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-3 py-2 text-[10pt]">
            <div className="space-y-1">
              <Label className="text-[10pt]">Kode ID</Label>
              <Input
                value={editingIdDraft}
                onChange={(e) => {
                  setEditingIdDraft(e.target.value);
                  setEditError('');
                }}
                required
                className="h-9 text-[10pt]"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[10pt]">Nama Versi KHS</Label>
              <Input
                value={editingNameDraft}
                onChange={(e) => {
                  setEditingNameDraft(e.target.value);
                  setEditError('');
                }}
                required
                className="h-9 text-[10pt]"
              />
            </div>
            {editError && <p className="text-[10pt] text-destructive">{editError}</p>}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                className="text-[10pt]"
                onClick={() => setEditingOriginalId(null)}
              >
                Batal
              </Button>
              <Button type="submit" className="text-[10pt]">
                Simpan Perubahan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
