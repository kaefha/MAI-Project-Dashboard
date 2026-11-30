'use client';

import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Check, Database, Pencil, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  INITIAL_MASTER_LOP_DATA,
  MASTER_LOP_CATEGORIES,
  MasterLopCategoryKey,
  MasterLopData,
  loadMasterLop,
  saveMasterLop,
} from '@/lib/master-lop';

export default function MasterDataLopPage() {
  const [data, setData] = useState<MasterLopData>(INITIAL_MASTER_LOP_DATA);
  const [activeKey, setActiveKey] = useState<MasterLopCategoryKey>('milestone');
  const [newValue, setNewValue] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingDraft, setEditingDraft] = useState('');

  useEffect(() => {
    setData(loadMasterLop());
  }, []);

  const updateData = (updater: (prev: MasterLopData) => MasterLopData) => {
    setData((prev) => {
      const next = updater(prev);
      saveMasterLop(next);
      return next;
    });
  };

  const activeCategory =
    MASTER_LOP_CATEGORIES.find((c) => c.key === activeKey) || MASTER_LOP_CATEGORIES[0];
  const items = data[activeKey] || [];

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newValue.trim();
    if (!trimmed) return;
    if (items.some((i) => i.toLowerCase() === trimmed.toLowerCase())) {
      setNewValue('');
      return;
    }
    updateData((prev) => ({
      ...prev,
      [activeKey]: [...(prev[activeKey] || []), trimmed],
    }));
    setNewValue('');
  };

  const handleSaveEdit = (index: number) => {
    const trimmed = editingDraft.trim();
    if (!trimmed) {
      setEditingIndex(null);
      return;
    }
    updateData((prev) => ({
      ...prev,
      [activeKey]: prev[activeKey].map((item, idx) => (idx === index ? trimmed : item)),
    }));
    setEditingIndex(null);
  };

  const handleDelete = (index: number) => {
    updateData((prev) => ({
      ...prev,
      [activeKey]: prev[activeKey].filter((_, idx) => idx !== index),
    }));
  };

  const handleResetCategory = () => {
    updateData((prev) => ({
      ...prev,
      [activeKey]: INITIAL_MASTER_LOP_DATA[activeKey],
    }));
  };

  return (
    <div className="space-y-4 text-[10pt] font-sans">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Database className="w-6 h-6 text-primary" />
            Master Data — LOP
          </h1>
          <p className="text-[10pt] text-muted-foreground">
            Kelola seluruh pilihan dropdown yang digunakan pada tabel LOP (nantinya disinkronkan dengan Spreadsheet).
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-4 items-start">
        {/* Sub Sidebar */}
        <Card className="p-2">
          <div className="px-2 py-1.5 text-[10pt] font-semibold text-muted-foreground border-b mb-1.5">
            Kategori Master LOP
          </div>
          <nav className="space-y-0.5">
            {MASTER_LOP_CATEGORIES.map((cat) => {
              const isActive = cat.key === activeKey;
              const count = (data[cat.key] || []).length;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => {
                    setActiveKey(cat.key);
                    setEditingIndex(null);
                    setNewValue('');
                  }}
                  className={cn(
                    'w-full flex items-center justify-between px-2.5 py-2 rounded-md text-[10pt] text-left transition-colors',
                    isActive
                      ? 'bg-primary text-primary-foreground font-medium'
                      : 'hover:bg-muted text-foreground'
                  )}
                >
                  <span className="truncate">{cat.label}</span>
                  <Badge
                    variant={isActive ? 'secondary' : 'outline'}
                    className="text-[9pt] h-5 px-1.5 ml-2 shrink-0"
                  >
                    {count}
                  </Badge>
                </button>
              );
            })}
          </nav>
        </Card>

        {/* Content Panel */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base">{activeCategory.label}</CardTitle>
                <CardDescription className="text-[10pt]">
                  {activeCategory.description}
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-[10pt] gap-1.5 w-fit"
                onClick={handleResetCategory}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Default
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleAdd} className="flex gap-2">
              <Input
                placeholder={`Tambah item ${activeCategory.label} baru...`}
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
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
                  <TableHead className="text-[10pt]">Nilai / Pilihan Dropdown</TableHead>
                  <TableHead className="w-28 text-center text-[10pt]">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item, idx) => (
                  <TableRow key={`${activeKey}-${idx}`}>
                    <TableCell className="text-[10pt] text-muted-foreground">{idx + 1}</TableCell>
                    <TableCell className="text-[10pt]">
                      {editingIndex === idx ? (
                        <Input
                          autoFocus
                          value={editingDraft}
                          onChange={(e) => setEditingDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveEdit(idx);
                            if (e.key === 'Escape') setEditingIndex(null);
                          }}
                          className="h-8 text-[10pt]"
                        />
                      ) : (
                        <span className="font-medium">{item}</span>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      {editingIndex === idx ? (
                        <div className="flex items-center justify-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-emerald-600"
                            onClick={() => handleSaveEdit(idx)}
                          >
                            <Check className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => setEditingIndex(null)}
                          >
                            <X className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => {
                              setEditingIndex(idx);
                              setEditingDraft(item);
                            }}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-destructive"
                            onClick={() => handleDelete(idx)}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center py-6 text-[10pt] text-muted-foreground">
                      Belum ada pilihan untuk {activeCategory.label}.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
