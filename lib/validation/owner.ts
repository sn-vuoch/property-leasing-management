import { z } from "zod";

import { optionalEmail, optionalText, requiredText } from "./shared";

export const ownerSchema = z.object({
  full_name: requiredText(100, "Full name"),
  phone: requiredText(20, "Phone"),
  email: optionalEmail(100),
  address: optionalText(255, "Address"),
});
