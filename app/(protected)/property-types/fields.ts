import type { RecordFormField } from "../_components/record-form";

export const propertyTypeFields: RecordFormField[] = [
  {
    name: "type_name",
    label: "Type name",
    type: "text",
    required: true,
    maxLength: 50,
  },
  {
    name: "description",
    label: "Description",
    type: "textarea",
    maxLength: 255,
    placeholder: "Optional short description",
  },
];
