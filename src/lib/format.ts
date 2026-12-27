export function fmtInt(n: number): string {
  return Math.round(n).toLocaleString('en-IN');
}

export function fmtPct(n: number, decimals = 1): string {
  return `${n.toFixed(decimals)}%`;
}

export function fmtSignedPct(n: number, decimals = 1): string {
  const sign = n > 0 ? '+' : n < 0 ? '−' : '';
  return `${sign}${Math.abs(n).toFixed(decimals)}%`;
}

export function fmtSignedPp(n: number, decimals = 1): string {
  const sign = n > 0 ? '+' : n < 0 ? '−' : '';
  return `${sign}${Math.abs(n).toFixed(decimals)} pp`;
}

export function fmtSignedInt(n: number): string {
  const sign = n > 0 ? '+' : n < 0 ? '−' : '';
  return `${sign}${Math.round(Math.abs(n)).toLocaleString('en-IN')}`;
}
