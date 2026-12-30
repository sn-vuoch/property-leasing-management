export function revalidatePath(_path: string, _type?: "page" | "layout"): void {
  // Cache invalidation depends on a running Next.js server; it carries no
  // authorization meaning, so tests do not need to replay it.
  void _path;
  void _type;
}

export function revalidateTag(_tag: string): void {
  void _tag;
}
