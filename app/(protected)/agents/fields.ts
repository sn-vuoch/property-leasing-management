import type { RecordFormField } from "../_components/record-form";

export const agentFields: RecordFormField[] = [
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
    required: true,
    maxLength: 100,
  },
  {
    name: "hire_date",
    label: "Hire date",
    type: "date",
    required: true,
  },
];
