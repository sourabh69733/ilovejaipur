// How often a line of numbers turns back by more than so much
export function swings(list, least) {
  let n = 0, hi = list[0], lo = list[0], way = 0;
  for (const x of list) {
    hi = Math.max(hi, x); lo = Math.min(lo, x);
    if (way >= 0 && x < hi - least) { if (way) n++; way = -1; lo = hi = x; } else if (way <= 0 && x > lo + least) { if (way) n++; way = 1; lo = hi = x; }
  }
  return n;
}
