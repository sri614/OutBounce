"use client";

import { useState, useEffect } from "react";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Trash2,
  Shield,
  HelpCircle,
  RefreshCw,
  Download,
} from "lucide-react";

interface Job {
  id: string;
  totalContacts: number;
  processed: number;
  validCount: number;
  invalidCount: number;
  disposableCount: number;
  catchAllCount: number;
  unknownCount: number;
  riskyCount: number;
  status: string;
  createdAt: string;
  hubspotListName: string | null;
}

interface Result {
  id: string;
  email: string;
  result: string;
  confidence: number;
  subStatus: string | null;
  isFreeProvider: boolean;
  isRoleBased: boolean;
  isCatchAll: boolean;
  isDisposable: boolean;
  mxFound: boolean;
  mxRecord: string | null;
  smtpProvider: string | null;
  suggestion: string | null;
  syncedToHubspot: boolean;
}

type FilterType = "all" | "valid" | "invalid" | "disposable" | "catch_all" | "risky" | "unknown";

export default function ResultsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedJob, setSelectedJob] = useState<string | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [filter, setFilter] = useState<FilterType>("all");
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    fetch("/api/verify/status")
      .then((res) => res.json())
      .then((data) => {
        const completedJobs = (data.jobs || []).filter(
          (j: Job) => j.status === "completed"
        );
        setJobs(completedJobs);
        if (completedJobs.length > 0) {
          setSelectedJob(completedJobs[0].id);
        }
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (!selectedJob) return;
    setLoading(true);

    fetch(
      `/api/results?jobId=${selectedJob}&filter=${filter}&limit=100`
    )
      .then((res) => res.json())
      .then((data) => {
        setResults(data.results || []);
        setLoading(false);
      });
  }, [selectedJob, filter]);

  const syncToHubSpot = async () => {
    if (!selectedJob) return;
    setSyncing(true);
    try {
      await fetch("/api/results/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId: selectedJob }),
      });
    } finally {
      setSyncing(false);
    }
  };

  const downloadCsv = () => {
    if (results.length === 0) return;

    const headers = [
      "Email",
      "Result",
      "Confidence",
      "Sub-Status",
      "Free Provider",
      "Role-Based",
      "Catch-All",
      "Disposable",
      "MX Found",
      "MX Record",
      "SMTP Provider",
      "Suggestion",
    ];

    const rows = results.map((r) => [
      r.email,
      r.result,
      r.confidence,
      r.subStatus || "",
      r.isFreeProvider,
      r.isRoleBased,
      r.isCatchAll,
      r.isDisposable,
      r.mxFound,
      r.mxRecord || "",
      r.smtpProvider || "",
      r.suggestion || "",
    ]);

    const csv = [headers, ...rows].map((row) => row.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `outbounce-results-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const currentJob = jobs.find((j) => j.id === selectedJob);

  const filters: { key: FilterType; label: string; icon: React.ElementType; color: string }[] = [
    { key: "all", label: "All", icon: Shield, color: "text-gray-600" },
    { key: "valid", label: "Valid", icon: CheckCircle2, color: "text-green-600" },
    { key: "invalid", label: "Invalid", icon: XCircle, color: "text-red-600" },
    { key: "risky", label: "Risky", icon: AlertTriangle, color: "text-yellow-600" },
    { key: "disposable", label: "Disposable", icon: Trash2, color: "text-orange-600" },
    { key: "catch_all", label: "Catch-All", icon: Shield, color: "text-blue-600" },
    { key: "unknown", label: "Unknown", icon: HelpCircle, color: "text-gray-500" },
  ];

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Results</h1>
          <p className="text-gray-600">
            View and export your verification results
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={syncToHubSpot}
            disabled={syncing || !selectedJob}
            className="inline-flex items-center gap-2 rounded-lg border bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`}
            />
            Sync to HubSpot
          </button>
          <button
            onClick={downloadCsv}
            disabled={results.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Job selector */}
      {jobs.length > 1 && (
        <div className="mb-6">
          <select
            value={selectedJob || ""}
            onChange={(e) => setSelectedJob(e.target.value)}
            className="rounded-lg border bg-white px-3 py-2 text-sm"
          >
            {jobs.map((job) => (
              <option key={job.id} value={job.id}>
                {new Date(job.createdAt).toLocaleDateString()}
                {job.hubspotListName ? ` - ${job.hubspotListName}` : ""} ({job.totalContacts} contacts)
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Summary pie chart style */}
      {currentJob && (
        <div className="mb-6 grid gap-4 md:grid-cols-6">
          {[
            { label: "Valid", count: currentJob.validCount, color: "bg-green-500" },
            { label: "Invalid", count: currentJob.invalidCount, color: "bg-red-500" },
            { label: "Risky", count: currentJob.riskyCount, color: "bg-yellow-500" },
            { label: "Disposable", count: currentJob.disposableCount, color: "bg-orange-500" },
            { label: "Catch-All", count: currentJob.catchAllCount, color: "bg-blue-500" },
            { label: "Unknown", count: currentJob.unknownCount, color: "bg-gray-400" },
          ].map((item) => (
            <div key={item.label} className="rounded-xl border bg-white p-4 text-center">
              <div className={`mx-auto mb-2 h-3 w-3 rounded-full ${item.color}`} />
              <p className="text-xl font-bold text-gray-900">{item.count}</p>
              <p className="text-xs text-gray-500">{item.label}</p>
              <p className="text-xs text-gray-400">
                {currentJob.totalContacts > 0
                  ? `${Math.round((item.count / currentJob.totalContacts) * 100)}%`
                  : "0%"}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="mb-4 flex gap-2 overflow-x-auto">
        {filters.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
              filter === f.key
                ? "bg-blue-100 text-blue-700"
                : "bg-white text-gray-600 hover:bg-gray-100"
            }`}
          >
            <f.icon className={`h-3.5 w-3.5 ${f.color}`} />
            {f.label}
          </button>
        ))}
      </div>

      {/* Results table */}
      <div className="rounded-xl border bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50 text-left text-gray-500">
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Result</th>
                <th className="px-4 py-3 font-medium">Confidence</th>
                <th className="px-4 py-3 font-medium">Details</th>
                <th className="px-4 py-3 font-medium">MX</th>
                <th className="px-4 py-3 font-medium">Suggestion</th>
                <th className="px-4 py-3 font-medium">Synced</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center">
                    <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
                  </td>
                </tr>
              ) : results.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-12 text-center text-gray-500"
                  >
                    No results found
                  </td>
                </tr>
              ) : (
                results.map((r) => (
                  <tr
                    key={r.id}
                    className="border-b last:border-0 hover:bg-gray-50"
                  >
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {r.email}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={r.result} />
                    </td>
                    <td className="px-4 py-3">
                      <ConfidenceBar value={r.confidence} />
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">
                      {[
                        r.isFreeProvider && "Free",
                        r.isRoleBased && "Role",
                        r.subStatus,
                      ]
                        .filter(Boolean)
                        .join(", ") || "-"}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">
                      {r.mxFound ? (
                        <span className="text-green-600">
                          {r.smtpProvider || "Yes"}
                        </span>
                      ) : (
                        <span className="text-red-600">No</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {r.suggestion ? (
                        <span className="text-blue-600">{r.suggestion}</span>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {r.syncedToHubspot ? (
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    valid: "bg-green-100 text-green-800",
    invalid: "bg-red-100 text-red-800",
    disposable: "bg-orange-100 text-orange-800",
    catch_all: "bg-blue-100 text-blue-800",
    risky: "bg-yellow-100 text-yellow-800",
    unknown: "bg-gray-100 text-gray-800",
  };

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
        styles[status] || styles.unknown
      }`}
    >
      {status.replace("_", "-")}
    </span>
  );
}

function ConfidenceBar({ value }: { value: number }) {
  const color =
    value >= 80
      ? "bg-green-500"
      : value >= 50
        ? "bg-yellow-500"
        : "bg-red-500";

  return (
    <div className="flex items-center gap-2">
      <div className="h-2 w-16 overflow-hidden rounded-full bg-gray-200">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${value}%` }}
        />
      </div>
      <span className="text-xs font-medium text-gray-600">{value}%</span>
    </div>
  );
}
