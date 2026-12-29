export function buildFormData(values: Record<string, string>) {
  const data = new FormData();

  Object.entries(values).forEach(([name, value]) => data.set(name, value));

  return data;
}
