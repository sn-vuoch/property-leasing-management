import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { getPermission } from "@/lib/permissions";

import { logout } from "./actions";

export const dynamic = "force-dynamic";

export default async function ProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  const displayName = session.user.name ?? session.user.id;
  const [
    propertyRead,
    leaseRead,
    paymentRead,
    propertyTypeRead,
    ownerRead,
    tenantRead,
    agentRead,
    userAccountRead,
    roleRead,
  ] = await Promise.all([
    getPermission("Property", "Read"),
    getPermission("Lease", "Read"),
    getPermission("Payment", "Read"),
    getPermission("PropertyType", "Read"),
    getPermission("Owner", "Read"),
    getPermission("Tenant", "Read"),
    getPermission("Agent", "Read"),
    getPermission("UserAccount", "Read"),
    getPermission("Role", "Read"),
  ]);
  const navigation = [
    { href: "/", label: "Dashboard", visible: true },
    { href: "/properties", label: "Properties", visible: propertyRead.allowed },
    { href: "/leases", label: "Leases", visible: leaseRead.allowed },
    { href: "/payments", label: "Payments", visible: paymentRead.allowed },
    {
      href: "/property-types",
      label: "Property types",
      visible: propertyTypeRead.allowed,
    },
    { href: "/owners", label: "Owners", visible: ownerRead.allowed },
    { href: "/tenants", label: "Tenants", visible: tenantRead.allowed },
    { href: "/agents", label: "Agents", visible: agentRead.allowed },
    { href: "/users", label: "Users", visible: userAccountRead.allowed },
    { href: "/roles", label: "Roles", visible: roleRead.allowed },
  ].filter((item) => item.visible);

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 font-sans dark:bg-black">
      <header className="border-b border-black/[.08] bg-white dark:border-white/[.145] dark:bg-zinc-950">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-6 py-4">
          <Link
            href="/"
            className="text-sm font-semibold tracking-tight text-black transition-colors hover:text-zinc-600 dark:text-zinc-50 dark:hover:text-zinc-300"
          >
            Property Leasing Management
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-zinc-600 dark:text-zinc-400">
              Signed in as {displayName}
            </span>
            <form action={logout}>
              <button
                type="submit"
                className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
        <nav
          aria-label="Main navigation"
          className="border-t border-black/[.08] dark:border-white/[.145]"
        >
          <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-6 py-2.5 text-sm">
            {navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="font-medium text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
      </header>
      {children}
    </div>
  );
}
