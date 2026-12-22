const toUTCDateKey = (date = new Date()) => {
  const d = new Date(date);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const startOfUTCDay = (date = new Date()) => {
  const d = new Date(date);
  d.setUTCHours(0, 0, 0, 0);
  return d;
};

const endOfUTCDay = (date = new Date()) => {
  const d = new Date(date);
  d.setUTCHours(23, 59, 59, 999);
  return d;
};

const addDaysUTC = (date, days) => {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
};

const diffDaysUTC = (keyA, keyB) => {
  const a = new Date(`${keyA}T00:00:00.000Z`).getTime();
  const b = new Date(`${keyB}T00:00:00.000Z`).getTime();
  return Math.round((a - b) / (24 * 60 * 60 * 1000));
};

const startOfUTCWeek = (date = new Date()) => {
  const d = startOfUTCDay(date);
  const day = d.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day; // Monday start
  return addDaysUTC(d, diff);
};

module.exports = {
  toUTCDateKey,
  startOfUTCDay,
  endOfUTCDay,
  addDaysUTC,
  diffDaysUTC,
  startOfUTCWeek,
};
