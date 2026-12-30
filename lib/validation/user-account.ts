import { z } from "zod";

import {
  optionalId,
  optionalPassword,
  requiredId,
  requiredPassword,
  requiredText,
} from "./shared";

const baseFields = {
  username: requiredText(50, "Username"),
  role_id: requiredId("Role"),
  owner_id: optionalId("Owner"),
  tenant_id: optionalId("Tenant"),
  agent_id: optionalId("Agent"),
};

function hasAtMostOneLink(data: {
  owner_id: number | null;
  tenant_id: number | null;
  agent_id: number | null;
}) {
  return (
    [data.owner_id, data.tenant_id, data.agent_id].filter(
      (value) => value !== null,
    ).length <= 1
  );
}

const linkLimit = {
  path: ["links"],
  message: "Link the account to at most one owner, tenant or agent.",
};

export const createUserSchema = z
  .object({
    ...baseFields,
    password: requiredPassword(),
  })
  .refine(hasAtMostOneLink, linkLimit);

export const updateUserSchema = z
  .object({
    ...baseFields,
    password: optionalPassword(),
  })
  .refine(hasAtMostOneLink, linkLimit);
