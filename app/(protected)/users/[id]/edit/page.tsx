import Link from "next/link";
import { notFound } from "next/navigation";

import { parsePositiveId } from "@/lib/ids";
import { getPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

import { AccessDenied } from "../../../_components/access-denied";
import {
  backLink,
  card,
  pageDescription,
  pageShell,
  pageTitle,
} from "../../../_components/styles";
import { updateUser } from "../../actions";
import { loadUserFormOptions } from "../../form-options";
import { UserForm } from "../../user-form";

export const dynamic = "force-dynamic";

export default async function EditUserPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = await params;
  const [readPermission, updatePermission] = await Promise.all([
    getPermission("UserAccount", "Read"),
    getPermission("UserAccount", "Update"),
  ]);

  if (!readPermission.allowed || !updatePermission.allowed) {
    return (
      <AccessDenied message="You do not have permission to edit users." />
    );
  }

  const id = parsePositiveId(rawId);

  if (id === null) {
    notFound();
  }

  const user = await prisma.userAccount.findFirst({
    where: {
      AND: [
        { user_id: id },
        ...(readPermission.where ? [readPermission.where] : []),
        ...(updatePermission.where ? [updatePermission.where] : []),
      ],
    },
    select: {
      user_id: true,
      username: true,
      role_id: true,
      owner_id: true,
      tenant_id: true,
      agent_id: true,
      is_active: true,
    },
  });

  if (!user) {
    notFound();
  }

  const options = await loadUserFormOptions();

  if (!options) {
    return (
      <AccessDenied message="You need permission to view roles, owners, tenants and agents to manage user accounts." />
    );
  }

  const roleAvailable = options.roles.some(
    (role) => role.role_id === user.role_id,
  );
  const ownerAvailable =
    user.owner_id === null ||
    options.owners.some((owner) => owner.owner_id === user.owner_id);
  const tenantAvailable =
    user.tenant_id === null ||
    options.tenants.some((tenant) => tenant.tenant_id === user.tenant_id);
  const agentAvailable =
    user.agent_id === null ||
    options.agents.some((agent) => agent.agent_id === user.agent_id);

  if (!roleAvailable || !ownerAvailable || !tenantAvailable || !agentAvailable) {
    return (
      <AccessDenied message="You need permission to view the selected role and linked records for this user." />
    );
  }

  return (
    <main className={pageShell}>
      <Link href="/users" className={backLink}>
        ← Users
      </Link>
      <h1 className={`mt-3 ${pageTitle}`}>Edit user</h1>
      <p className={pageDescription}>
        Update the login details for &quot;{user.username}&quot;.
      </p>
      <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
        This account is {user.is_active ? "active" : "inactive"}. Use the
        users list to activate or deactivate it. Role and link changes take
        effect on this account&apos;s next request.
      </p>
      <section className={`mt-8 w-full max-w-2xl p-6 ${card}`}>
        <UserForm
          action={updateUser.bind(null, id)}
          mode="edit"
          roles={options.roles}
          owners={options.owners}
          tenants={options.tenants}
          agents={options.agents}
          initialValues={{
            username: user.username,
            role_id: String(user.role_id),
            owner_id: user.owner_id === null ? "" : String(user.owner_id),
            tenant_id:
              user.tenant_id === null ? "" : String(user.tenant_id),
            agent_id: user.agent_id === null ? "" : String(user.agent_id),
          }}
          cancelHref="/users"
        />
      </section>
    </main>
  );
}
