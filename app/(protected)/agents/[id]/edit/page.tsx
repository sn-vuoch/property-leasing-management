import Link from "next/link";
import { notFound } from "next/navigation";

import { dateToInputValue } from "@/lib/dates";
import { parsePositiveId } from "@/lib/ids";
import { getPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

import { AccessDenied } from "../../../_components/access-denied";
import { RecordForm } from "../../../_components/record-form";
import {
  backLink,
  card,
  pageDescription,
  pageShell,
  pageTitle,
} from "../../../_components/styles";
import { updateAgent } from "../../actions";
import { agentFields } from "../../fields";

export const dynamic = "force-dynamic";

export default async function EditAgentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = await params;
  const [readPermission, updatePermission] = await Promise.all([
    getPermission("Agent", "Read"),
    getPermission("Agent", "Update"),
  ]);

  if (!readPermission.allowed || !updatePermission.allowed) {
    return (
      <AccessDenied message="You do not have permission to edit agents." />
    );
  }

  const id = parsePositiveId(rawId);

  if (id === null) {
    notFound();
  }

  const agent = await prisma.agent.findFirst({
    where: {
      AND: [
        { agent_id: id },
        ...(readPermission.where ? [readPermission.where] : []),
        ...(updatePermission.where ? [updatePermission.where] : []),
      ],
    },
  });

  if (!agent) {
    notFound();
  }

  return (
    <main className={pageShell}>
      <Link href="/agents" className={backLink}>
        ← Agents
      </Link>
      <h1 className={`mt-3 ${pageTitle}`}>Edit agent</h1>
      <p className={pageDescription}>Update &quot;{agent.full_name}&quot;.</p>
      <section className={`mt-8 w-full max-w-2xl p-6 ${card}`}>
        <RecordForm
          action={updateAgent.bind(null, id)}
          fields={agentFields}
          initialValues={{
            full_name: agent.full_name,
            phone: agent.phone,
            email: agent.email,
            hire_date: dateToInputValue(agent.hire_date),
          }}
          submitLabel="Save changes"
          cancelHref="/agents"
        />
      </section>
    </main>
  );
}
