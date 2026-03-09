"use client";

import { useEffect, useState, FormEvent } from "react";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  HelpCircle,
  Trash2,
  Shield,
  Search,
  Mail,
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
  completedAt: string | null;
  hubspotListName: string | null;
}

interface TestResult {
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
  verifiedAt: string;
}

const statusStyles: Record<string, string> = {
  valid: "bg-green-100 text-green-800",
  invalid: "bg-red-100 text-red-800",
  disposable: "bg-orange-100 text-orange-800",
  catch_all: "bg-blue-100 text-blue-800",
  risky: "bg-yellow-100 text-yellow-800",
  unknown: "bg-gray-100 text-gray-800",
};

export default function DashboardPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  // Quick test state
  const [testEmail, setTestEmail] = useState("");
  const [testLoading, setTestLoading] = useState(false);
  const [testResult, setTestResult] = useState<TestResult | null>(null);
  const [testError, setTestError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/verify/status")
      .then((res) => res.json())
      .then((data) => {
        setJobs(data.jobs || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const handleTestVerify = async (e: FormEvent) => {
    e.preventDefault();
    if (!testEmail.trim()) return;

    setTestLoading(true);
    setTestResult(null);
    setTestError(null);

    try {
      const res = await fetch("/api/verify/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: testEmail.trim() }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Verification failed");
      }

      const data = await res.json();
      setTestResult(data);
    } catch (err) {
      setTestError(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setTestLoading(false);
    }
  };

  const latestJob = jobs[0];

  const stats = latestJob
    ? [
        {
          label: "Valid",
          value: latestJob.validCount,
          icon: CheckCircle2,
          color: "text-green-600",
          bg: "bg-green-50",
        },
        {
          label: "Invalid",
          value: latestJob.invalidCount,
          icon: XCircle,
          color: "text-red-600",
          bg: "bg-red-50",
        },
        {
          label: "Risky",
          value: latestJob.riskyCount,
          icon: AlertTriangle,
          color: "text-yellow-600",
          bg: "bg-yellow-50",
        },
        {
          label: "Disposable",
          value: latestJob.disposableCount,
          icon: Trash2,
          color: "text-orange-600",
          bg: "bg-orange-50",
        },
        {
          label: "Catch-All",
          value: latestJob.catchAllCount,
          icon: Shield,
          color: "text-blue-600",
          bg: "bg-blue-50",
        },
        {
          label: "Unknown",
          value: latestJob.unknownCount,
          icon: HelpCircle,
          color: "text-gray-600",
          bg: "bg-gray-50",
        },
      ]
    : [];

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600">
          Overview of your email verification results
        </p>
      </div>

      {/* Quick Email Test */}
      <div className="mb-8 rounded-xl border bg-white p-6">
        <div className="mb-4 flex items-center gap-2">
          <Mail className="h-5 w-5 text-blue-600" />
          <h2 className="text-lg font-semibold text-gray-900">
            Quick Email Test
          </h2>
        </div>
        <form onSubmit={handleTestVerify} className="flex gap-3">
          <input
            type="email"
            value={testEmail}
            onChange={(e) => setTestEmail(e.target.value)}
            placeholder="Enter an email address to verify..."
            className="flex-1 rounded-lg border bg-white px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            disabled={testLoading}
          />
          <button
            type="submit"
            disabled={testLoading || !testEmail.trim()}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition disabled:opacity-50"
          >
            {testLoading ? (
              <>
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Verifying...
              </>
            ) : (
              <>
                <Search className="h-4 w-4" />
                Verify
              </>
            )}
          </button>
        </form>

        {/* Error */}
        {testError && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {testError}
          </div>
        )}

        {/* Result */}
        {testResult && (
          <div className="mt-4 rounded-lg border bg-gray-50 p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="font-medium text-gray-900">
                  {testResult.email}
                </span>
                <span
                  className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    statusStyles[testResult.result] || statusStyles.unknown
                  }`}
                >
                  {testResult.result.replace("_", "-")}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-2 w-20 overflow-hidden rounded-full bg-gray-200">
                  <div
                    className={`h-full rounded-full ${
                      testResult.confidence >= 80
                        ? "bg-green-500"
                        : testResult.confidence >= 50
                          ? "bg-yellow-500"
                          : "bg-red-500"
                    }`}
                    style={{ width: `${testResult.confidence}%` }}
                  />
                </div>
                <span className="text-sm font-medium text-gray-600">
                  {testResult.confidence}%
                </span>
              </div>
            </div>

            {testResult.subStatus && (
              <p className="mb-3 text-sm text-gray-500">
                Sub-status:{" "}
                <span className="font-medium text-gray-700">
                  {testResult.subStatus.replace(/_/g, " ")}
                </span>
              </p>
            )}

            <div className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
              <div className="flex justify-between">
                <span className="text-gray-500">MX Record</span>
                <span className="font-medium text-gray-900">
                  {testResult.mxFound ? (
                    <span className="text-green-600">
                      {testResult.mxRecord || "Found"}
                    </span>
                  ) : (
                    <span className="text-red-600">Not found</span>
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">SMTP Provider</span>
                <span className="font-medium text-gray-900">
                  {testResult.smtpProvider || "-"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Catch-All</span>
                <span className="font-medium text-gray-900">
                  {testResult.isCatchAll ? (
                    <span className="text-yellow-600">Yes</span>
                  ) : (
                    "No"
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Free Provider</span>
                <span className="font-medium text-gray-900">
                  {testResult.isFreeProvider ? "Yes" : "No"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Role-Based</span>
                <span className="font-medium text-gray-900">
                  {testResult.isRoleBased ? (
                    <span className="text-yellow-600">Yes</span>
                  ) : (
                    "No"
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Disposable</span>
                <span className="font-medium text-gray-900">
                  {testResult.isDisposable ? (
                    <span className="text-red-600">Yes</span>
                  ) : (
                    "No"
                  )}
                </span>
              </div>
              {testResult.suggestion && (
                <div className="flex justify-between sm:col-span-2 lg:col-span-3">
                  <span className="text-gray-500">Suggestion</span>
                  <span className="font-medium text-blue-600">
                    Did you mean {testResult.suggestion}?
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {!latestJob ? (
        <div className="rounded-xl border bg-white p-12 text-center">
          <Shield className="mx-auto mb-4 h-12 w-12 text-gray-300" />
          <h2 className="mb-2 text-lg font-semibold text-gray-900">
            No Verifications Yet
          </h2>
          <p className="mb-6 text-gray-600">
            Start by verifying your HubSpot contacts
          </p>
          <a
            href="/dashboard/verify"
            className="inline-flex rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition"
          >
            Verify Contacts
          </a>
        </div>
      ) : (
        <>
          {/* Stats cards */}
          <div className="mb-8 grid gap-4 md:grid-cols-3 lg:grid-cols-6">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border bg-white p-4"
              >
                <div className="flex items-center gap-2">
                  <div className={`rounded-lg p-2 ${stat.bg}`}>
                    <stat.icon className={`h-4 w-4 ${stat.color}`} />
                  </div>
                </div>
                <p className="mt-3 text-2xl font-bold text-gray-900">
                  {stat.value.toLocaleString()}
                </p>
                <p className="text-sm text-gray-500">{stat.label}</p>
              </div>
            ))}
          </div>

          {/* Latest job info */}
          <div className="rounded-xl border bg-white p-6">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">
              Latest Verification
            </h2>
            <div className="grid gap-4 md:grid-cols-5">
              <div>
                <p className="text-sm text-gray-500">Status</p>
                <p className="font-medium">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      latestJob.status === "completed"
                        ? "bg-green-100 text-green-800"
                        : latestJob.status === "processing"
                          ? "bg-blue-100 text-blue-800"
                          : latestJob.status === "failed"
                            ? "bg-red-100 text-red-800"
                            : "bg-gray-100 text-gray-800"
                    }`}
                  >
                    {latestJob.status}
                  </span>
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">List</p>
                <p className="font-medium">
                  {latestJob.hubspotListName || "All Contacts"}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Contacts</p>
                <p className="font-medium">
                  {latestJob.totalContacts.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Processed</p>
                <p className="font-medium">
                  {latestJob.processed.toLocaleString()} /{" "}
                  {latestJob.totalContacts.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Started</p>
                <p className="font-medium">
                  {new Date(latestJob.createdAt).toLocaleString()}
                </p>
              </div>
            </div>

            {/* Progress bar */}
            {latestJob.status === "processing" && (
              <div className="mt-4">
                <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all duration-500"
                    style={{
                      width: `${(latestJob.processed / latestJob.totalContacts) * 100}%`,
                    }}
                  />
                </div>
                <p className="mt-1 text-sm text-gray-500">
                  {Math.round(
                    (latestJob.processed / latestJob.totalContacts) * 100
                  )}
                  % complete
                </p>
              </div>
            )}
          </div>

          {/* Past jobs */}
          {jobs.length > 1 && (
            <div className="mt-6 rounded-xl border bg-white p-6">
              <h2 className="mb-4 text-lg font-semibold text-gray-900">
                Past Verifications
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-gray-500">
                      <th className="pb-3 font-medium">Date</th>
                      <th className="pb-3 font-medium">List</th>
                      <th className="pb-3 font-medium">Contacts</th>
                      <th className="pb-3 font-medium">Valid</th>
                      <th className="pb-3 font-medium">Invalid</th>
                      <th className="pb-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {jobs.slice(1).map((job) => (
                      <tr key={job.id} className="border-b last:border-0">
                        <td className="py-3">
                          {new Date(job.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 text-gray-600">
                          {job.hubspotListName || "All Contacts"}
                        </td>
                        <td className="py-3">{job.totalContacts}</td>
                        <td className="py-3 text-green-600">
                          {job.validCount}
                        </td>
                        <td className="py-3 text-red-600">
                          {job.invalidCount}
                        </td>
                        <td className="py-3">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                              job.status === "completed"
                                ? "bg-green-100 text-green-800"
                                : "bg-gray-100 text-gray-800"
                            }`}
                          >
                            {job.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
