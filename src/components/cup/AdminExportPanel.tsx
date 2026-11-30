import { useState } from "react";
import JSZip from "jszip";
import { Download, FileArchive, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cupApi } from "@/lib/cupApi";
import { buildAdminExport } from "@/lib/adminExport";
import { deliverFile } from "@/lib/download";
import type { AdminListResponse } from "@/lib/cupTypes";

interface PreparedExport {
  blob: Blob;
  filename: string;
  contactCount: number;
  moneyWarning?: string;
}

export default function AdminExportPanel({ token, insights }: { token: string; insights: AdminListResponse }) {
  const [preparing, setPreparing] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [prepared, setPrepared] = useState<PreparedExport | null>(null);

  const prepare = async () => {
    setPreparing(true);
    try {
      const [data, money] = await Promise.all([
        cupApi.admin.exportData(token),
        cupApi.admin.money(token).then(
          (value) => ({ value, error: "" }),
          (error: unknown) => ({ value: null, error: error instanceof Error ? error.message : "Unavailable" }),
        ),
      ]);
      const { files, contactCount } = buildAdminExport(data, {
        insights,
        money: money.value,
        moneyError: money.error || undefined,
      });
      const zip = new JSZip();
      files.forEach((file) => zip.file(file.name, new Blob([file.contents], { type: file.type })));
      const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE" });
      setPrepared({
        blob,
        filename: `swapnserve-admin-${data.exported_at.slice(0, 10)}.zip`,
        contactCount,
        moneyWarning: money.error || undefined,
      });
      toast.success("Your private export is ready to download.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not prepare the export.");
    } finally {
      setPreparing(false);
    }
  };

  return (
    <section className="rounded-xl border border-border bg-card p-5" aria-labelledby="admin-export-title">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl">
          <div className="mb-2 flex items-center gap-2">
            <FileArchive className="h-5 w-5 text-primary" />
            <h2 id="admin-export-title" className="font-section text-lg font-bold">Export all admin data</h2>
          </div>
          <p className="text-sm text-muted-foreground">
            Download one ZIP with a deduplicated contact list for Claude, plus teams, players, payments,
            volunteers, ideas, the waiting list, fixtures, money and visitor summaries.
          </p>
          <p className="mt-2 flex items-start gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            Private contact details and team links are included. Store the file securely. Review every email before sending, and involve a parent or guardian for under-18 volunteers.
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-stretch gap-2 sm:flex-row lg:flex-col xl:flex-row">
          <Button type="button" variant="outline" onClick={prepare} disabled={preparing || downloading}>
            {preparing ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileArchive className="h-4 w-4" />}
            {preparing ? "Preparing export" : prepared ? "Prepare fresh export" : "Prepare export"}
          </Button>
          {prepared && (
            <Button
              type="button"
              onClick={async () => {
                setDownloading(true);
                try {
                  await deliverFile(prepared.blob, prepared.filename);
                } finally {
                  setDownloading(false);
                }
              }}
              disabled={downloading}
            >
              {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              Download ZIP
            </Button>
          )}
        </div>
      </div>
      {prepared && (
        <div className="mt-4 border-t border-border pt-3 text-sm" role="status">
          Ready: {prepared.contactCount} unique email contact{prepared.contactCount === 1 ? "" : "s"} in {prepared.filename}.
          {prepared.moneyWarning && (
            <span className="mt-1 block text-muted-foreground">The card-provider breakdown could not be included: {prepared.moneyWarning}</span>
          )}
        </div>
      )}
    </section>
  );
}
