"use client";

import { Shield, ExternalLink } from "lucide-react";

export default function SettingsPage() {
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-600">
          Manage your OutBounce connection and preferences
        </p>
      </div>

      {/* HubSpot Connection */}
      <div className="mb-6 rounded-xl border bg-white p-6">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-gray-900">
          <Shield className="h-5 w-5 text-blue-600" />
          HubSpot Connection
        </h2>
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-lg bg-green-50 px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="h-2.5 w-2.5 rounded-full bg-green-500" />
              <span className="text-sm font-medium text-green-800">
                Connected
              </span>
            </div>
            <a
              href="https://app.hubspot.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm text-blue-600 hover:underline"
            >
              Open HubSpot
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <form action="/api/auth/logout" method="POST">
            <button
              type="submit"
              className="rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 transition"
            >
              Disconnect HubSpot Account
            </button>
          </form>
        </div>
      </div>

      {/* Custom Properties Info */}
      <div className="mb-6 rounded-xl border bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold text-gray-900">
          HubSpot Custom Properties
        </h2>
        <p className="mb-4 text-sm text-gray-600">
          OutBounce creates the following custom properties on your HubSpot
          contacts:
        </p>
        <div className="space-y-3">
          {[
            {
              name: "outbounce_email_status",
              desc: "Email verification result (valid, invalid, disposable, catch-all, unknown, risky)",
            },
            {
              name: "outbounce_confidence",
              desc: "Confidence score from 0 to 100",
            },
            {
              name: "outbounce_verified_at",
              desc: "Date and time the email was last verified",
            },
            {
              name: "outbounce_to_be_validated",
              desc: "Checkbox indicating contact is queued for validation",
            },
          ].map((prop) => (
            <div key={prop.name} className="rounded-lg bg-gray-50 px-4 py-3">
              <code className="text-sm font-medium text-blue-600">
                {prop.name}
              </code>
              <p className="mt-1 text-xs text-gray-500">{prop.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Verification Settings */}
      <div className="rounded-xl border bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold text-gray-900">
          About OutBounce
        </h2>
        <div className="space-y-2 text-sm text-gray-600">
          <p>
            OutBounce is a free email verification tool built for HubSpot users.
          </p>
          <p>
            We check your contacts against multiple verification steps: syntax
            validation, disposable email detection, DNS/MX record verification,
            role-based account detection, and typo suggestion.
          </p>
          <p className="mt-4 text-xs text-gray-400">
            Version 1.0.0 | Built with Next.js + AWS Lambda
          </p>
        </div>
      </div>
    </div>
  );
}
