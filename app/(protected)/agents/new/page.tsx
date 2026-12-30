import Link from "next/link";

import { getPermission } from "@/lib/permissions";

import { AccessDenied } from "../../_components/access-denied";
import { RecordForm } from "../../_components/record-form";
import {
  backLink,
  card,
  pageDescription,
  pageShell,
  pageTitle,
} from "../../_components/styles";
import { createAgent } from "../actions";
import { agentFields } from "../fields";

export const dynamic = "force-dynamic";

export default async function NewAgentPage() {
  const permission = await getPermission("Agent", "Create");

  if (!permission.allowed) {
    return (
      <AccessDenied message="You do not have permission to create agents." />
    );
  }

  return (
    <main className={pageShell}>
      <Link href="/agents" className={backLink}>
        ← Agents
      </Link>
      <h1 className={`mt-3 ${pageTitle}`}>New agent</h1>
      <p className={pageDescription}>
        Add a staff member who manages properties and leases.
      </p>
      <section className={`mt-8 w-full max-w-2xl p-6 ${card}`}>
        <RecordForm
          action={createAgent}
          fields={agentFields}
          submitLabel="Create agent"
          cancelHref="/agents"
        />
      </section>
    </main>
  );
}
