"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  HelpCircle,
  Trash2,
  Shield,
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

export default function DashboardPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/verify/status")
      .then((res) => res.json())
      .then((data) => {
        setJobs(data.jobs || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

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
