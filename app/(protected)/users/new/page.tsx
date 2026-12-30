import Link from "next/link";

import { getPermission } from "@/lib/permissions";

import { AccessDenied } from "../../_components/access-denied";
import {
  SetupNotice,
  type SetupNoticeItem,
} from "../../_components/setup-notice";
import {
  backLink,
  card,
  pageDescription,
  pageShell,
  pageTitle,
} from "../../_components/styles";
import { createUser } from "../actions";
import { loadUserFormOptions } from "../form-options";
import { UserForm } from "../user-form";

export const dynamic = "force-dynamic";

export default async function NewUserPage() {
  const permission = await getPermission("UserAccount", "Create");

  if (!permission.allowed) {
    return (
      <AccessDenied message="You do not have permission to create users." />
    );
  }

  const options = await loadUserFormOptions();

  if (!options) {
    return (
      <AccessDenied message="You need permission to view roles, owners, tenants and agents to manage user accounts." />
    );
  }

  if (options.roles.length === 0) {
    const roleCreate = await getPermission("Role", "Create");
    const items: SetupNoticeItem[] = [
      {
        message: "No role is available to assign.",
        ...(roleCreate.allowed
          ? { actionHref: "/roles/new", actionLabel: "New role" }
          : {}),
      },
    ];

    return (
      <SetupNotice
        title="New user"
        description="A user account must be assigned to a role."
        backHref="/users"
        backLabel="Users"
        items={items}
      />
    );
  }

  return (
    <main className={pageShell}>
      <Link href="/users" className={backLink}>
        ← Users
      </Link>
      <h1 className={`mt-3 ${pageTitle}`}>New user</h1>
      <p className={pageDescription}>
        Create a login account and assign its role and optional linked record.
      </p>
      <section className={`mt-8 w-full max-w-2xl p-6 ${card}`}>
        <UserForm
          action={createUser}
          mode="create"
          roles={options.roles}
          owners={options.owners}
          tenants={options.tenants}
          agents={options.agents}
          cancelHref="/users"
        />
      </section>
    </main>
  );
}
