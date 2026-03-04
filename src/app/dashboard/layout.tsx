import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  Shield,
  LayoutDashboard,
  CheckCircle,
  BarChart3,
  Settings,
  LogOut,
} from "lucide-react";

async function getSession() {
  const cookieStore = await cookies();
  const session = cookieStore.get("outbounce_session");
  if (!session?.value) return null;

  try {
    return JSON.parse(Buffer.from(session.value, "base64").toString());
  } catch {
    return null;
  }
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  if (!session) {
    redirect("/");
  }

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="w-64 border-r bg-white">
        <div className="flex h-full flex-col">
          {/* Logo */}
          <div className="flex items-center gap-2 border-b px-6 py-4">
            <Shield className="h-7 w-7 text-blue-600" />
            <span className="text-lg font-bold text-gray-900">OutBounce</span>
          </div>

          {/* Nav links */}
          <nav className="flex-1 px-3 py-4">
            <div className="space-y-1">
              <NavLink
                href="/dashboard"
                icon={<LayoutDashboard className="h-5 w-5" />}
              >
                Dashboard
              </NavLink>
              <NavLink
                href="/dashboard/verify"
                icon={<CheckCircle className="h-5 w-5" />}
              >
                Verify Contacts
              </NavLink>
              <NavLink
                href="/dashboard/results"
                icon={<BarChart3 className="h-5 w-5" />}
              >
                Results
              </NavLink>
              <NavLink
                href="/dashboard/settings"
                icon={<Settings className="h-5 w-5" />}
              >
                Settings
              </NavLink>
            </div>
          </nav>

          {/* Portal info + logout */}
          <div className="border-t p-4">
            <p className="mb-2 text-xs text-gray-500">
              Portal: {session.portalId}
            </p>
            <form action="/api/auth/logout" method="POST">
              <button
                type="submit"
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-gray-100 transition"
              >
                <LogOut className="h-4 w-4" />
                Disconnect
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 bg-gray-50">
        <div className="mx-auto max-w-6xl px-8 py-8">{children}</div>
      </main>
    </div>
  );
}

function NavLink({
  href,
  icon,
  children,
}: {
  href: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition"
    >
      {icon}
      {children}
    </Link>
  );
}
