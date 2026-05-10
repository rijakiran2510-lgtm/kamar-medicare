export const PKR = new Intl.NumberFormat("en-PK", {
  style: "currency",
  currency: "PKR",
  maximumFractionDigits: 0,
});

export function formatPKR(n: number | string | null | undefined) {
  const v = Number(n ?? 0);
  return PKR.format(isFinite(v) ? v : 0);
}
