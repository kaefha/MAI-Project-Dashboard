'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FolderKanban } from 'lucide-react';

export default function FoListFbbPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">FO List — FBB</h1>
          <p className="text-sm text-muted-foreground">
            Daftar LOP Project FBB beserta kebutuhan material hingga rekonsiliasi.
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FolderKanban className="w-5 h-5 text-primary" />
            FBB Project &amp; Material Requirement
          </CardTitle>
          <CardDescription>
            Halaman ini siap dirancang struktur tabel, filter branch, kebutuhan material, log perubahan, dan rekonsiliasinya.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
            Belum ada data FBB. Struktur kolom &amp; fitur UI akan dibangun di sini sebelum dipetakan ke Spreadsheet.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
