import { z } from "zod";

import { requiredText } from "./shared";

export const roleSchema = z.object({
  role_name: requiredText(30, "Role name"),
});
