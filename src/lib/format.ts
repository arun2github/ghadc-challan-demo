export const pad = (n: number | string, l = 2) => String(n).padStart(l, "0");

export const ymd = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const todayStr = () => ymd(new Date());

/** yyyy-mm-dd -> dd/mm/yyyy */
export const dmy = (s?: string) => {
  if (!s) return "";
  const [y, m, d] = s.split("-");
  return `${d}/${m}/${y}`;
};

export const nowHM = () => {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** Financial year short form, e.g. "26-27" */
export const fy = (s: string) => {
  const [y, m] = s.split("-").map(Number);
  const a = m >= 4 ? y : y - 1;
  return `${String(a).slice(2)}-${String(a + 1).slice(2)}`;
};

/** Financial year long form, e.g. "2026–27" */
export const fyLong = (s: string) => fy(s).replace(/^(\d\d)-(\d\d)$/, "20$1–$2");

export const inr = (n: number | string) =>
  Number(n || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export function prevWorkDay(s: string) {
  const d = new Date(s + "T12:00:00");
  do d.setDate(d.getDate() - 1);
  while (d.getDay() === 0);
  return ymd(d);
}

const A = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const B = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

/** Amount in words, Indian numbering. */
export function words(n: number) {
  n = Math.round(n);
  const two = (x: number) => (x < 20 ? A[x] : B[Math.floor(x / 10)] + (x % 10 ? " " + A[x % 10] : ""));
  const three = (x: number) => {
    const h = Math.floor(x / 100), r = x % 100;
    return (h ? A[h] + " Hundred" + (r ? " " : "") : "") + (r ? two(r) : "");
  };
  if (!n) return "Rupees Zero only";
  let s = "";
  const cr = Math.floor(n / 1e7); n %= 1e7;
  const l = Math.floor(n / 1e5); n %= 1e5;
  const t = Math.floor(n / 1000); n %= 1000;
  if (cr) s += three(cr) + " Crore ";
  if (l) s += two(l) + " Lakh ";
  if (t) s += two(t) + " Thousand ";
  if (n) s += three(n);
  return "Rupees " + s.trim() + " only";
}

export const digits = (v: string) => v.replace(/[^0-9]/g, "");
