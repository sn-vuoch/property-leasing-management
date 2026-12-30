import { z } from "zod";

import { requiredDateOnly, requiredEmail, requiredText } from "./shared";

export const agentSchema = z.object({
  full_name: requiredText(100, "Full name"),
  phone: requiredText(20, "Phone"),
  email: requiredEmail(100),
  hire_date: requiredDateOnly("Hire date"),
});
