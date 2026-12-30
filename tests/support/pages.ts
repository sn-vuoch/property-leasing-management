import { isValidElement, type ReactNode } from "react";

import { AccessDenied } from "@/app/(protected)/_components/access-denied";

export function isAccessDenied(result: unknown): boolean {
  return isValidElement(result) && result.type === AccessDenied;
}

/**
 * Collect the text a server component returned without rendering or executing
 * client components. Record tables put their cells directly in the tree, so
 * this is enough to assert which rows a list page actually selected.
 */
export function pageText(node: ReactNode | unknown): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }

  if (Array.isArray(node)) {
    return node.map((child) => pageText(child)).join(" ");
  }

  if (isValidElement<{ children?: ReactNode }>(node)) {
    return pageText(node.props.children);
  }

  return "";
}
