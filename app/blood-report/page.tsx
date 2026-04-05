"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type LabValue = {
  testName: string;
  value: number | string;
  unit: string;
  referenceRange: string;
  flag: "normal" | "low" | "high" | "borderline";
  category: string;
};

type ParsedReport = {
  reportType: string;
  labValues: LabValue[];
  reportDate: string | null;
  summary: string;
};

type StoredReport = {
  id: string;
  fileName: string;
  uploadedAt: string;
  labData: ParsedReport;
};

const flagColors: Record<string, string> = {
  normal: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
  low: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300",
  high: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  borderline: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300",
};

function LabTable({ labValues }: { labValues: LabValue[] }) {
  const categories = [...new Set(labValues.map((v) => v.category))];

  return (
    <div className="space-y-4">
      {categories.map((cat) => (
        <div key={cat}>
          <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">{cat}</h4>
          <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-sm">
              <thead className="bg-zinc-50 dark:bg-zinc-900">
                <tr>
                  <th className="text-left p-2.5 font-medium">Test</th>
                  <th className="text-right p-2.5 font-medium">Value</th>
                  <th className="text-left p-2.5 font-medium">Unit</th>
                  <th className="text-left p-2.5 font-medium">Reference</th>
                  <th className="text-center p-2.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {labValues
                  .filter((v) => v.category === cat)
                  .map((v, i) => (
                    <tr key={i} className="border-t border-zinc-200 dark:border-zinc-800">
                      <td className="p-2.5 font-medium">{v.testName}</td>
                      <td className="p-2.5 text-right font-mono">{v.value}</td>
                      <td className="p-2.5 text-zinc-500">{v.unit}</td>
                      <td className="p-2.5 text-zinc-500">{v.referenceRange}</td>
                      <td className="p-2.5 text-center">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${flagColors[v.flag] || ""}`}>
                          {v.flag}
                        </span>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function BloodReportPage() {
  const [reports, setReports] = useState<StoredReport[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [lastParsed, setLastParsed] = useState<ParsedReport | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const loadReports = useCallback(async () => {
    const res = await fetch("/api/blood-report");
    const j = await res.json();
    if (res.ok) setReports(j.reports);
  }, []);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const uploadFile = async (file: File) => {
    setUploading(true);
    setUploadError(null);
    setLastParsed(null);

    try {
      const form = new FormData();
      form.append("file", file);

      const res = await fetch("/api/blood-report", { method: "POST", body: form });
      const j = await res.json();

      if (!res.ok) throw new Error(j.error || "Upload failed");

      setLastParsed(j.parsed);
      await loadReports();
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleFiles = (files: FileList | null) => {
    if (!files?.length) return;
    void uploadFile(files[0]);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <span>🩸</span> Blood Report
        </h1>
        <p className="text-sm text-zinc-500 mt-1">Upload a lab report and we&apos;ll extract the data for personalized food suggestions</p>
      </div>

      {/* Upload area */}
      <div
        className={`relative rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
          dragOver
            ? "border-teal-400 bg-teal-50 dark:bg-teal-950/30"
            : "border-zinc-300 dark:border-zinc-700 hover:border-teal-400 hover:bg-teal-50/50 dark:hover:bg-teal-950/20"
        }`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFiles(e.dataTransfer.files); }}
      >
        <input
          ref={fileRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,.pdf"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        {uploading ? (
          <div className="space-y-3">
            <div className="text-3xl animate-pulse">🔬</div>
            <p className="text-teal-700 dark:text-teal-300 font-medium">Analyzing report with AI...</p>
            <p className="text-xs text-zinc-500">This may take 10-20 seconds</p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="text-4xl">📄</div>
            <p className="font-medium text-zinc-700 dark:text-zinc-300">
              Drop a blood report here or{" "}
              <button type="button" onClick={() => fileRef.current?.click()} className="text-teal-600 hover:underline font-semibold">
                browse files
              </button>
            </p>
            <p className="text-xs text-zinc-500">Supports JPEG, PNG, WebP, and PDF</p>
          </div>
        )}
      </div>

      {uploadError && (
        <p className="text-sm text-red-600 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl p-3">
          {uploadError}
        </p>
      )}

      {/* Just-extracted results */}
      {lastParsed && (
        <section className="rounded-2xl border border-teal-200 dark:border-teal-800 bg-white dark:bg-zinc-900 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="font-semibold flex items-center gap-2">
              <span>✅</span> Extraction Complete
            </h2>
            <span className="text-xs text-zinc-500">{lastParsed.reportType}</span>
          </div>

          {lastParsed.summary && (
            <p className="text-sm text-zinc-700 dark:text-zinc-300 bg-zinc-50 dark:bg-zinc-800 rounded-xl p-3">
              {lastParsed.summary}
            </p>
          )}

          {lastParsed.labValues.some((v) => v.flag !== "normal") && (
            <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-3">
              <p className="text-sm font-medium text-amber-900 dark:text-amber-200 mb-1">Flagged values:</p>
              <ul className="text-sm text-amber-800 dark:text-amber-300 space-y-0.5">
                {lastParsed.labValues
                  .filter((v) => v.flag !== "normal")
                  .map((v, i) => (
                    <li key={i}>
                      <span className="font-medium">{v.testName}</span>: {v.value} {v.unit}{" "}
                      <span className={`font-semibold ${v.flag === "low" ? "text-red-600" : "text-amber-600"}`}>({v.flag})</span>{" "}
                      <span className="text-zinc-500">ref: {v.referenceRange}</span>
                    </li>
                  ))}
              </ul>
            </div>
          )}

          <LabTable labValues={lastParsed.labValues} />

          <p className="text-xs text-zinc-400">
            AI-extracted values — always verify against the original report. Not for clinical decisions.
          </p>
        </section>
      )}

      {/* History */}
      {reports.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-semibold flex items-center gap-2">
            <span>📋</span> Report History
          </h2>
          {reports.map((r) => (
            <details key={r.id} className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm">
              <summary className="p-4 cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/50 rounded-2xl transition-colors">
                <span className="font-medium">{r.fileName}</span>
                <span className="text-sm text-zinc-500 ml-3">{new Date(r.uploadedAt).toLocaleDateString()}</span>
                <span className="text-sm text-zinc-500 ml-2">
                  ({r.labData.labValues?.length || 0} values,{" "}
                  {r.labData.labValues?.filter((v: LabValue) => v.flag !== "normal").length || 0} flagged)
                </span>
              </summary>
              <div className="px-4 pb-4">
                {r.labData.summary && (
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-3">{r.labData.summary}</p>
                )}
                {r.labData.labValues && <LabTable labValues={r.labData.labValues} />}
              </div>
            </details>
          ))}
        </section>
      )}

      {reports.length === 0 && !lastParsed && (
        <div className="text-center py-8">
          <p className="text-4xl mb-3">🔬</p>
          <p className="text-zinc-500">No blood reports uploaded yet. Upload one to get personalized food suggestions!</p>
        </div>
      )}
    </div>
  );
}
