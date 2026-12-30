import { z } from "zod";

import { optionalEmail, requiredText } from "./shared";

export const tenantSchema = z.object({
  full_name: requiredText(100, "Full name"),
  national_id: requiredText(30, "National ID"),
  phone: requiredText(20, "Phone"),
  email: optionalEmail(100),
});
