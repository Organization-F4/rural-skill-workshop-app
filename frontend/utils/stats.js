// Small date + number helpers for the dashboards and charts.
export const startOfDay = (d) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

export const sameDay = (a, b) => startOfDay(a).getTime() === startOfDay(b).getTime();

export const daysUntil = (date) => Math.round((startOfDay(date) - startOfDay(new Date())) / 86400000);

export const whenLabel = (date) => {
  const n = daysUntil(date);
  if (n === 0) return 'Aaj';
  if (n === 1) return 'Kal';
  if (n > 1) return `${n} din baad`;
  if (n === -1) return 'Kal tha';
  return `${-n} din pehle`;
};

export const todayLong = () =>
  new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });

export const shortDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Last `count` months ending this month: [{ key: '2026-12', label: 'Dec' }, ...]
export const lastMonths = (count = 6) => {
  const now = new Date();
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (count - 1 - i), 1);
    return { key: `${d.getFullYear()}-${d.getMonth()}`, label: MONTH[d.getMonth()] };
  });
};
export const monthKey = (date) => {
  const d = new Date(date);
  return `${d.getFullYear()}-${d.getMonth()}`;
};

// Running total of items by day, oldest first: returns { values, labels }
export const cumulative = (dates, days = 14) => {
  const end = startOfDay(new Date());
  const values = [];
  const labels = [];
  const sorted = dates.map((d) => new Date(d)).sort((a, b) => a - b);
  for (let i = days - 1; i >= 0; i--) {
    const day = new Date(end.getTime() - i * 86400000);
    const next = new Date(day.getTime() + 86400000);
    values.push(sorted.filter((d) => d < next).length);
    labels.push(day.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }));
  }
  return { values, labels };
};

export const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);

export const rateLabel = (p) => (p >= 75 ? 'Badhiya' : p >= 40 ? 'Theek' : p > 0 ? 'Kam' : 'Shuru karo');
