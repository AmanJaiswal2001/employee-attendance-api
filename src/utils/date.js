const config = require('../config');

/**
 * Returns a date as 'YYYY-MM-DD' in the company timezone (APP_TIMEZONE).
 * Using the company timezone means a check-in at 00:30 IST counts for the correct day,
 * even though the server stores timestamps in UTC.
 */
const toLocalDateString = (date = new Date()) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: config.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);

const today = () => toLocalDateString(new Date());

/**
 * Counts working days (Mon–Fri) between two 'YYYY-MM-DD' dates, both inclusive.
 */
const countWorkingDays = (startDate, endDate) => {
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  let count = 0;
  for (let d = start; d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    const day = d.getUTCDay();
    if (day !== 0 && day !== 6) count += 1;
  }
  return count;
};

module.exports = { today, toLocalDateString, countWorkingDays };
