import { z } from "zod";

import { optionalText, requiredText } from "./shared";

export const propertyTypeSchema = z.object({
  type_name: requiredText(50, "Type name"),
  description: optionalText(255, "Description"),
});
