import { getPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function loadPropertyFormOptions() {
  const [ownerRead, propertyTypeRead] = await Promise.all([
    getPermission("Owner", "Read"),
    getPermission("PropertyType", "Read"),
  ]);

  if (!ownerRead.allowed || !propertyTypeRead.allowed) {
    return null;
  }

  const [owners, propertyTypes] = await Promise.all([
    prisma.owner.findMany({
      where: ownerRead.where ?? {},
      select: { owner_id: true, full_name: true },
      orderBy: [{ full_name: "asc" }, { owner_id: "asc" }],
    }),
    prisma.propertyType.findMany({
      where: propertyTypeRead.where ?? {},
      select: { type_id: true, type_name: true },
      orderBy: [{ type_name: "asc" }, { type_id: "asc" }],
    }),
  ]);

  return { owners, propertyTypes };
}
