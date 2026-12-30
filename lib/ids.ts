export function parsePositiveId(value: string): number | null {
  if (!/^[1-9]\d*$/.test(value)) {
    return null;
  }

  const id = Number(value);

  return Number.isSafeInteger(id) ? id : null;
}

export function isPositiveId(value: number): boolean {
  return Number.isSafeInteger(value) && value > 0;
}
