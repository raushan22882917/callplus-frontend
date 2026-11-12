"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Upload } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { ImportResult, apiImportLeads } from "@/lib/api/crm";
import { getApiErrorMessage } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function ImportLeadsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const qc = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [source, setSource] = useState("import");
  const [result, setResult] = useState<ImportResult | null>(null);

  const reset = () => {
    setFile(null);
    setResult(null);
  };

  const run = useMutation({
    mutationFn: () => apiImportLeads(file!, source.trim() || "import"),
    onSuccess: (r) => {
      setResult(r);
      qc.invalidateQueries({ queryKey: ["crm"] });
      toast.success(`${r.created} lead${r.created === 1 ? "" : "s"} imported`);
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Import failed")),
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) reset();
        onOpenChange(o);
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Import leads from CSV</DialogTitle>
          <DialogDescription>
            Columns: name (required), email, phone, company, source, tags (separated by ; or |), stage,
            value, currency. Each row needs an email or phone. Duplicates of existing leads are skipped.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="csv-file">CSV file (max 2 MB)</Label>
            <Input
              id="csv-file"
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                setResult(null);
              }}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="csv-source">Default source</Label>
            <Input id="csv-source" value={source} onChange={(e) => setSource(e.target.value)} />
          </div>
          {result && (
            <div className="rounded-lg border border-stone-200 p-3 text-xs space-y-2">
              <p className="font-medium text-stone-900">
                {result.created} created, {result.skipped.length} skipped
              </p>
              {result.skipped.length > 0 && (
                <ul className="max-h-40 overflow-y-auto space-y-1 text-stone-500">
                  {result.skipped.map((s) => (
                    <li key={`${s.row}-${s.reason}`}>
                      <span className="font-mono">Row {s.row}:</span> {s.reason}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            {result ? "Close" : "Cancel"}
          </Button>
          <Button size="sm" disabled={!file || run.isPending} onClick={() => run.mutate()}>
            {run.isPending ? (
              <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="mr-1.5 h-3.5 w-3.5" />
            )}
            Import
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
