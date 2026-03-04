import Link from "next/link";
import {
  Shield,
  Zap,
  BarChart3,
  RefreshCw,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      {/* Nav */}
      <nav className="border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <Shield className="h-8 w-8 text-blue-600" />
            <span className="text-xl font-bold text-gray-900">OutBounce</span>
          </div>
          <Link
            href="/api/auth/hubspot"
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition"
          >
            Connect HubSpot
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="bg-gradient-to-b from-blue-50 to-white px-6 py-24">
        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-4 inline-flex items-center rounded-full bg-blue-100 px-4 py-1.5 text-sm font-medium text-blue-700">
            Free for HubSpot users
          </div>
          <h1 className="mb-6 text-5xl font-bold tracking-tight text-gray-900">
            Verify Your HubSpot Emails
            <br />
            <span className="text-blue-600">In Minutes, Not Days</span>
          </h1>
          <p className="mb-8 text-xl text-gray-600">
            Connect your HubSpot account, verify all your contacts, and write
            results back automatically. No CSV uploads. No manual work.
          </p>
          <div className="flex items-center justify-center gap-4">
            <Link
              href="/api/auth/hubspot"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-8 py-3.5 text-lg font-medium text-white hover:bg-blue-700 transition shadow-lg shadow-blue-200"
            >
              Get Started Free
              <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
          <p className="mt-4 text-sm text-gray-500">
            No credit card required. Free forever for HubSpot users.
          </p>
        </div>
      </section>

      {/* How it works */}
      <section className="px-6 py-20">
        <div className="mx-auto max-w-5xl">
          <h2 className="mb-12 text-center text-3xl font-bold text-gray-900">
            How It Works
          </h2>
          <div className="grid gap-8 md:grid-cols-3">
            <div className="rounded-xl border bg-white p-8 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
                <span className="text-xl font-bold text-blue-600">1</span>
              </div>
              <h3 className="mb-2 text-lg font-semibold">Connect HubSpot</h3>
              <p className="text-gray-600">
                One-click OAuth connection. We securely access your contacts.
              </p>
            </div>
            <div className="rounded-xl border bg-white p-8 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
                <span className="text-xl font-bold text-blue-600">2</span>
              </div>
              <h3 className="mb-2 text-lg font-semibold">
                Verify Automatically
              </h3>
              <p className="text-gray-600">
                We run syntax, disposable, DNS, and deliverability checks on
                every contact.
              </p>
            </div>
            <div className="rounded-xl border bg-white p-8 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
                <span className="text-xl font-bold text-blue-600">3</span>
              </div>
              <h3 className="mb-2 text-lg font-semibold">
                Results in HubSpot
              </h3>
              <p className="text-gray-600">
                Verification results are written back as custom properties on
                each contact.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="bg-gray-50 px-6 py-20">
        <div className="mx-auto max-w-5xl">
          <h2 className="mb-12 text-center text-3xl font-bold text-gray-900">
            What We Check
          </h2>
          <div className="grid gap-6 md:grid-cols-2">
            {[
              {
                icon: CheckCircle2,
                title: "Syntax Validation",
                desc: "RFC 5322 compliant email format checking",
              },
              {
                icon: Shield,
                title: "Disposable Detection",
                desc: "500+ known disposable email providers detected",
              },
              {
                icon: Zap,
                title: "DNS/MX Verification",
                desc: "Checks if the domain can actually receive emails",
              },
              {
                icon: BarChart3,
                title: "Confidence Scoring",
                desc: "0-100 confidence score for every email address",
              },
              {
                icon: RefreshCw,
                title: "Auto-Sync to HubSpot",
                desc: "Results written back as custom contact properties",
              },
              {
                icon: Shield,
                title: "Role-Based Detection",
                desc: "Identifies admin@, info@, support@ type addresses",
              },
            ].map((feature) => (
              <div
                key={feature.title}
                className="flex gap-4 rounded-xl border bg-white p-6"
              >
                <feature.icon className="h-6 w-6 shrink-0 text-blue-600" />
                <div>
                  <h3 className="mb-1 font-semibold text-gray-900">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-gray-600">{feature.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 py-20">
        <div className="mx-auto max-w-3xl rounded-2xl bg-blue-600 p-12 text-center">
          <h2 className="mb-4 text-3xl font-bold text-white">
            Clean Your HubSpot List Today
          </h2>
          <p className="mb-8 text-lg text-blue-100">
            Stop sending to invalid emails. Protect your sender reputation.
          </p>
          <Link
            href="/api/auth/hubspot"
            className="inline-flex items-center gap-2 rounded-lg bg-white px-8 py-3.5 text-lg font-medium text-blue-600 hover:bg-blue-50 transition"
          >
            Connect HubSpot Free
            <ArrowRight className="h-5 w-5" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t bg-white px-6 py-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-blue-600" />
            <span className="font-semibold text-gray-900">OutBounce</span>
          </div>
          <p className="text-sm text-gray-500">
            Free email verification for HubSpot users
          </p>
        </div>
      </footer>
    </div>
  );
}
