import Link from "next/link";

import { formatDateOnly } from "@/lib/dates";
import { getPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

import { AccessDenied } from "../_components/access-denied";
import { DeleteForm } from "../_components/delete-form";
import {
  card,
  pageDescription,
  pageShell,
  pageTitle,
  primaryLink,
  secondaryLink,
  table,
  tableCell,
  tableHead,
  tableHeaderCell,
} from "../_components/styles";
import { deleteAgent } from "./actions";

export const dynamic = "force-dynamic";

export default async function AgentsPage() {
  const readPermission = await getPermission("Agent", "Read");

  if (!readPermission.allowed) {
    return (
      <AccessDenied message="You do not have permission to view agents." />
    );
  }

  const [createPermission, updatePermission, deletePermission] =
    await Promise.all([
      getPermission("Agent", "Create"),
      getPermission("Agent", "Update"),
      getPermission("Agent", "Delete"),
    ]);
  const agents = await prisma.agent.findMany({
    where: readPermission.where ?? {},
    orderBy: { agent_id: "asc" },
  });
  const hasActions = updatePermission.allowed || deletePermission.allowed;

  return (
    <main className={pageShell}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className={pageTitle}>Agents</h1>
          <p className={pageDescription}>
            Staff who manage properties and leases.
          </p>
        </div>
        {createPermission.allowed ? (
          <Link href="/agents/new" className={primaryLink}>
            New agent
          </Link>
        ) : null}
      </div>

      <div className={`mt-6 overflow-x-auto ${card}`}>
        {agents.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-zinc-500">
            No agents yet.
          </p>
        ) : (
          <table className={table}>
            <thead className={tableHead}>
              <tr>
                <th scope="col" className={tableHeaderCell}>
                  Full name
                </th>
                <th scope="col" className={tableHeaderCell}>
                  Phone
                </th>
                <th scope="col" className={tableHeaderCell}>
                  Email
                </th>
                <th scope="col" className={tableHeaderCell}>
                  Hire date
                </th>
                {hasActions ? (
                  <th scope="col" className={tableHeaderCell}>
                    Actions
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {agents.map((agent) => (
                <tr key={agent.agent_id}>
                  <td
                    className={`${tableCell} font-medium text-black dark:text-zinc-50`}
                  >
                    {agent.full_name}
                  </td>
                  <td className={tableCell}>{agent.phone}</td>
                  <td className={tableCell}>{agent.email}</td>
                  <td className={`${tableCell} whitespace-nowrap`}>
                    {formatDateOnly(agent.hire_date)}
                  </td>
                  {hasActions ? (
                    <td className={tableCell}>
                      <div className="flex flex-col items-start gap-2">
                        {updatePermission.allowed ? (
                          <Link
                            href={`/agents/${agent.agent_id}/edit`}
                            className={secondaryLink}
                          >
                            Edit
                          </Link>
                        ) : null}
                        {deletePermission.allowed ? (
                          <DeleteForm
                            action={deleteAgent.bind(null, agent.agent_id)}
                            confirmMessage={`Delete agent "${agent.full_name}"? This cannot be undone.`}
                          />
                        ) : null}
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}
