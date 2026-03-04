"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Play,
  RefreshCw,
  CheckCircle2,
  Users,
  AlertCircle,
  Clock,
  SkipForward,
  List,
} from "lucide-react";

interface HubSpotList {
  id: string;
  name: string;
  type: string;
  size: number;
  updatedAt: string;
}

interface Contact {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  company: string;
  emailStatus: string | null;
  confidence: number | null;
  verifiedAt: string | null;
}

interface JobStatus {
  id: string;
  status: string;
  totalContacts: number;
  processed: number;
  validCount: number;
  invalidCount: number;
  disposableCount: number;
  catchAllCount: number;
  unknownCount: number;
  riskyCount: number;
  skippedCount?: number;
  hubspotListName?: string | null;
}

export default function VerifyPage() {
  const [lists, setLists] = useState<HubSpotList[]>([]);
  const [selectedListId, setSelectedListId] = useState<string>("");
  const [selectedListName, setSelectedListName] = useState<string>("");
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchingLists, setFetchingLists] = useState(true);
  const [fetchingContacts, setFetchingContacts] = useState(false);
  const [currentJob, setCurrentJob] = useState<JobStatus | null>(null);
  const [skippedFromStart, setSkippedFromStart] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  // Fetch lists on mount
  useEffect(() => {
    setFetchingLists(true);
    fetch("/api/lists")
      .then((res) => res.json())
      .then((data) => {
        if (data.error) throw new Error(data.error);
        setLists(data.lists || []);
      })
      .catch((err) => {
        setError(
          err instanceof Error ? err.message : "Failed to fetch lists"
        );
      })
      .finally(() => setFetchingLists(false));
  }, []);

  // Fetch contacts when a list is selected
  const fetchContacts = useCallback(
    async (listId: string) => {
      if (!listId) {
        setContacts([]);
        return;
      }
      setFetchingContacts(true);
      setError(null);
      try {
        const res = await fetch(`/api/contacts?listId=${listId}`);
        const data = await res.json();
        if (data.error) throw new Error(data.error);
        setContacts(data.contacts || []);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to fetch contacts"
        );
      } finally {
        setFetchingContacts(false);
      }
    },
    []
  );

  const handleListChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const listId = e.target.value;
    const list = lists.find((l) => l.id === listId);
    setSelectedListId(listId);
    setSelectedListName(list?.name || "");
    setCurrentJob(null);
    setSkippedFromStart(0);
    fetchContacts(listId);
  };

  // Poll for job status
  useEffect(() => {
    if (!currentJob || currentJob.status !== "processing") return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(
          `/api/verify/status?jobId=${currentJob.id}`
        );
        const data = await res.json();
        if (data.job) {
          setCurrentJob(data.job);
          if (
            data.job.status === "completed" ||
            data.job.status === "failed"
          ) {
            clearInterval(interval);
            if (selectedListId) fetchContacts(selectedListId);
          }
        }
      } catch {
        // Ignore polling errors
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [currentJob, selectedListId, fetchContacts]);

  const startVerification = async () => {
    if (!selectedListId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/verify/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listId: selectedListId,
          listName: selectedListName,
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setSkippedFromStart(data.skipped || 0);
      setCurrentJob({
        id: data.jobId,
        status: "processing",
        totalContacts: data.totalContacts,
        processed: 0,
        validCount: 0,
        invalidCount: 0,
        disposableCount: 0,
        catchAllCount: 0,
        unknownCount: 0,
        riskyCount: 0,
        skippedCount: data.skipped || 0,
        hubspotListName: data.listName,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to start verification"
      );
    } finally {
      setLoading(false);
    }
  };

  // Compute contact stats
  const emailContacts = contacts;
  const verifiedContacts = contacts.filter((c) => c.emailStatus);
  const ninetyDaysAgo = new Date();
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
  const recentlyVerified = contacts.filter((c) => {
    if (!c.verifiedAt) return false;
    return new Date(c.verifiedAt) >= ninetyDaysAgo;
  });
  const toBeVerified = emailContacts.length - recentlyVerified.length;

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Verify Contacts
          </h1>
          <p className="text-gray-600">
            Select a HubSpot list and verify email addresses
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-6 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {/* List picker */}
      <div className="mb-6 rounded-xl border bg-white p-6">
        <div className="flex items-center gap-3 mb-4">
          <List className="h-5 w-5 text-blue-600" />
          <h2 className="font-semibold text-gray-900">Select a List</h2>
        </div>
        {fetchingLists ? (
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <RefreshCw className="h-4 w-4 animate-spin" />
            Loading lists from HubSpot...
          </div>
        ) : lists.length === 0 ? (
          <p className="text-sm text-gray-500">
            No lists found. Create a list in HubSpot first, then refresh.
          </p>
        ) : (
          <select
            value={selectedListId}
            onChange={handleListChange}
            className="w-full rounded-lg border bg-white px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="">Choose a list...</option>
            {lists.map((list) => (
              <option key={list.id} value={list.id}>
                {list.name} ({list.size.toLocaleString()} contacts, {list.type})
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Summary cards — shown after list selected */}
      {selectedListId && !fetchingContacts && contacts.length > 0 && (
        <div className="mb-6 grid gap-4 md:grid-cols-4">
          <div className="rounded-xl border bg-white p-5">
            <div className="flex items-center gap-3">
              <Users className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-2xl font-bold text-gray-900">
                  {emailContacts.length.toLocaleString()}
                </p>
                <p className="text-sm text-gray-500">Contacts with Email</p>
              </div>
            </div>
          </div>
          <div className="rounded-xl border bg-white p-5">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-2xl font-bold text-gray-900">
                  {verifiedContacts.length.toLocaleString()}
                </p>
                <p className="text-sm text-gray-500">Previously Verified</p>
              </div>
            </div>
          </div>
          <div className="rounded-xl border bg-white p-5">
            <div className="flex items-center gap-3">
              <SkipForward className="h-5 w-5 text-yellow-600" />
              <div>
                <p className="text-2xl font-bold text-gray-900">
                  {recentlyVerified.length.toLocaleString()}
                </p>
                <p className="text-sm text-gray-500">
                  Verified &lt; 90 Days (Skip)
                </p>
              </div>
            </div>
          </div>
          <div className="rounded-xl border bg-white p-5">
            <div className="flex items-center gap-3">
              <Clock className="h-5 w-5 text-orange-600" />
              <div>
                <p className="text-2xl font-bold text-gray-900">
                  {toBeVerified.toLocaleString()}
                </p>
                <p className="text-sm text-gray-500">To Be Verified</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {fetchingContacts && (
        <div className="mb-6 flex items-center gap-2 rounded-lg border bg-white p-6 text-sm text-gray-500">
          <RefreshCw className="h-4 w-4 animate-spin" />
          Loading contacts from list...
        </div>
      )}

      {selectedListId && !fetchingContacts && contacts.length === 0 && !error && (
        <div className="mb-6 flex items-center gap-2 rounded-lg border bg-white p-6 text-sm text-gray-500">
          <AlertCircle className="h-4 w-4 shrink-0" />
          No contacts with email addresses found in this list.
        </div>
      )}

      {/* Start verification button */}
      {selectedListId && !fetchingContacts && contacts.length > 0 && !currentJob && (
        <div className="mb-6 flex items-center gap-3">
          <button
            onClick={startVerification}
            disabled={loading || toBeVerified === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition disabled:opacity-50"
          >
            <Play className="h-4 w-4" />
            {loading ? "Starting..." : `Start Verification (${toBeVerified.toLocaleString()} contacts)`}
          </button>
          {toBeVerified === 0 && (
            <span className="text-sm text-gray-500">
              All contacts were verified within the last 90 days
            </span>
          )}
        </div>
      )}

      {/* Job progress */}
      {currentJob && currentJob.status === "processing" && (
        <div className="mb-6 rounded-xl border bg-white p-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">
              Verification in Progress
              {currentJob.hubspotListName && (
                <span className="ml-2 text-sm font-normal text-gray-500">
                  — {currentJob.hubspotListName}
                </span>
              )}
            </h2>
            <span className="text-sm text-gray-500">
              {currentJob.processed} / {currentJob.totalContacts}
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-gray-200">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-700"
              style={{
                width: `${
                  currentJob.totalContacts > 0
                    ? (currentJob.processed / currentJob.totalContacts) * 100
                    : 0
                }%`,
              }}
            />
          </div>
          <div className="mt-3 grid grid-cols-6 gap-2 text-center text-xs">
            <div>
              <span className="font-semibold text-green-600">
                {currentJob.validCount}
              </span>
              <p className="text-gray-500">Valid</p>
            </div>
            <div>
              <span className="font-semibold text-red-600">
                {currentJob.invalidCount}
              </span>
              <p className="text-gray-500">Invalid</p>
            </div>
            <div>
              <span className="font-semibold text-orange-600">
                {currentJob.disposableCount}
              </span>
              <p className="text-gray-500">Disposable</p>
            </div>
            <div>
              <span className="font-semibold text-blue-600">
                {currentJob.catchAllCount}
              </span>
              <p className="text-gray-500">Catch-All</p>
            </div>
            <div>
              <span className="font-semibold text-yellow-600">
                {currentJob.riskyCount}
              </span>
              <p className="text-gray-500">Risky</p>
            </div>
            <div>
              <span className="font-semibold text-gray-600">
                {currentJob.unknownCount}
              </span>
              <p className="text-gray-500">Unknown</p>
            </div>
          </div>
        </div>
      )}

      {currentJob && currentJob.status === "completed" && (
        <div className="mb-6 flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            Verification completed
            {currentJob.hubspotListName && ` for "${currentJob.hubspotListName}"`}!
            {skippedFromStart > 0 && ` (${skippedFromStart} contacts skipped — verified within 90 days)`}
            {" "}Results have been synced to HubSpot.
          </span>
          <a
            href="/dashboard/results"
            className="ml-auto font-medium underline"
          >
            View Results
          </a>
        </div>
      )}

      {currentJob && currentJob.status === "failed" && (
        <div className="mb-6 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          Verification failed. Please try again.
        </div>
      )}

      {/* Contacts preview table */}
      {selectedListId && contacts.length > 0 && (
        <div className="rounded-xl border bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50 text-left text-gray-500">
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Company</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Confidence</th>
                </tr>
              </thead>
              <tbody>
                {contacts.slice(0, 100).map((contact) => (
                  <tr
                    key={contact.id}
                    className="border-b last:border-0 hover:bg-gray-50"
                  >
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {contact.email}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {contact.firstName} {contact.lastName}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {contact.company}
                    </td>
                    <td className="px-4 py-3">
                      {contact.emailStatus ? (
                        <StatusBadge status={contact.emailStatus} />
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {contact.confidence !== null ? (
                        <span
                          className={`font-medium ${
                            contact.confidence >= 80
                              ? "text-green-600"
                              : contact.confidence >= 50
                                ? "text-yellow-600"
                                : "text-red-600"
                          }`}
                        >
                          {contact.confidence}%
                        </span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {contacts.length > 100 && (
            <div className="border-t px-4 py-3 text-center text-sm text-gray-500">
              Showing first 100 of {contacts.length.toLocaleString()} contacts
            </div>
          )}
        </div>
      )}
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
