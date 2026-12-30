type ReferenceCount = {
  count: number;
  singular: string;
  plural: string;
};

/**
 * Builds the message shown when PostgreSQL refuses to delete a referenced row.
 * For example: one property and one user account still reference this owner.
 */
export function referenceDeleteMessage(
  entityLabel: string,
  recordName: string,
  references: ReferenceCount[],
): string | null {
  const used = references.filter((reference) => reference.count > 0);

  if (used.length === 0) {
    return null;
  }

  const parts = used.map(
    ({ count, singular, plural }) =>
      `${count} ${count === 1 ? singular : plural}`,
  );
  const joined =
    parts.length === 1
      ? parts[0]
      : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
  const total = used.reduce((sum, reference) => sum + reference.count, 0);

  return `Cannot delete "${recordName}" because ${joined} still ${
    total === 1 ? "references" : "reference"
  } this ${entityLabel}.`;
}
