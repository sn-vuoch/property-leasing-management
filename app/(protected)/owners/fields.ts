import type { RecordFormField } from "../_components/record-form";

export const ownerFields: RecordFormField[] = [
  {
    name: "full_name",
    label: "Full name",
    type: "text",
    required: true,
    maxLength: 100,
  },
  {
    name: "phone",
    label: "Phone",
    type: "tel",
    required: true,
    maxLength: 20,
  },
  {
    name: "email",
    label: "Email",
    type: "email",
    maxLength: 100,
    placeholder: "Optional",
  },
  {
    name: "address",
    label: "Address",
    type: "textarea",
    maxLength: 255,
    placeholder: "Optional",
  },
];
