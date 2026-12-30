import { formatDateOnly } from "@/lib/dates";
import {
  getLeaseOwnWhere,
  getPermission,
  type PermissionResult,
} from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export type PaymentFormOptions = {
  leases: { lease_id: number; label: string }[];
};

export async function loadPaymentFormOptions(
  permission: PermissionResult<"Payment">,
): Promise<PaymentFormOptions | null> {
  const leaseRead = await getPermission("Lease", "Read");

  if (!leaseRead.allowed) {
    return null;
  }

  let ownLeaseWhere = null;

  if (permission.scope === "Own") {
    ownLeaseWhere = getLeaseOwnWhere(permission);

    if (!ownLeaseWhere) {
      return null;
    }
  }

  const where = ownLeaseWhere
    ? { AND: [leaseRead.where ?? {}, ownLeaseWhere] }
    : (leaseRead.where ?? {});
  const leases = await prisma.lease.findMany({
    where,
    select: {
      lease_id: true,
      start_date: true,
      end_date: true,
      property: { select: { property_code: true } },
      tenant: { select: { full_name: true } },
    },
    orderBy: { lease_id: "asc" },
  });

  return {
    leases: leases.map((lease) => ({
      lease_id: lease.lease_id,
      label: `Lease #${lease.lease_id} — ${lease.property.property_code} — ${
        lease.tenant.full_name
      } (${formatDateOnly(lease.start_date)} – ${formatDateOnly(
        lease.end_date,
      )})`,
    })),
  };
}
