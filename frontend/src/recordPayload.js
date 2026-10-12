// Collection routes may return either a plain array or a paginated envelope.
export function recordRows(payload) {
  if (Array.isArray(payload)) return payload;
  return Array.isArray(payload?.data) ? payload.data : [];
}

export function recordTotal(payload) {
  const total = Number(payload?.pagination?.total);
  return Number.isFinite(total) ? total : recordRows(payload).length;
}
