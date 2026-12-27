// Shared wording of the Discord messages. Same style as Headquarters' alerts:
// English, one line, then HORSE, RACE, RACECOURSE. France Galop's own words
// (race names, categories, status codes) are kept as received.

const COUNTRIES = 'GB|IRE|FR|USA|AUS|GER|ITY|JPN|NZ|ARG|BRZ|CAN|CHI|DEN|HK|IND|KOR|MAC|MEX|NOR|PER|POL|POR|SAF|SIN|SPA|SWE|SWI|TUR|UAE|URU';
const SEX_AGE = new RegExp(`(?:\\s+\\(?(?:${COUNTRIES})\\)?)?\\s+[MFH]\\.?\\s*(?:[A-Z]+\\.)*\\s*\\d+\\s*a\\b.*$`, 'i');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "KHOZAN GB H.PS. 3 a. ... (Sup.)" -> "KHOZAN". Only a full sex-and-age suffix is removed. */
const horseName = (name) => (name || '').replace(SEX_AGE, '').replace(/\s*\(Sup\.?\).*$/i, '').trim();

/** "((Classe 3))" or "(Maiden)" -> "Classe 3", "Maiden"; "-" -> "". */
const category = (cat) => {
  const c = (cat || '').replace(/^[\s(]+|[\s)]+$/g, '');
  return c === '-' ? '' : c;
};

/** "1.600" -> "1600m". */
const distance = (dist) => {
  const d = (dist || '').replace(/[.\s]/g, '');
  return /^\d+$/.test(d) ? `${d}m` : '';
};

/** "23/12/2026" -> "23 Dec 2026". */
const day = (date) => {
  const m = (date || '').match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  return m && MONTHS[m[2] - 1] ? `${Number(m[1])} ${MONTHS[m[2] - 1]} ${m[3]}` : (date || '');
};

/** { hour: 19, minute: 43 } -> "19:43". */
const time = (t) => (t ? `${String(t.hour).padStart(2, '0')}:${String(t.minute).padStart(2, '0')}` : '');

/** "1" -> "1st"; a France Galop code ("TB", "AR") is kept as received. */
const placing = (place) => {
  const p = (place || '').trim();
  if (!/^\d+$/.test(p) || Number(p) === 0) return p || 'no placing';
  const n = Number(p);
  const suffix = n % 100 >= 11 && n % 100 <= 13 ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th';
  return `${n}${suffix}`;
};

const link = (text, url) => (url && url.startsWith('http') ? `[${text}](${url})` : text);

/** Join the parts that exist, with a comma. */
const list = (...parts) => parts.filter(Boolean).join(', ');

/** ["A", "B", "C"] -> "A, B and C". */
const names = (all) => (all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all[all.length - 1]}`);

/** Rows of the same race together, in the order received. A row without an address stays alone. */
const byRace = (rows) => {
  const groups = new Map();
  rows.forEach((r, i) => {
    const key = r.raceUrl || `no-url-${i}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
  });
  return [...groups.values()];
};

/** Alert before the off. `runners`: our horses in one race. */
const raceAlert = (runners) => {
  const r = runners[0];
  const who = names(runners.map((x) => `**${horseName(x.horse)}**`));
  const detail = list(category(r.cat), distance(r.dist));
  return `🚨 Race at ${time(r.postTime)} Paris time: ${list(who, r.race, r.track)}.${detail ? ` ${detail}.` : ''} ${link('Race page', r.raceUrl)}`;
};

/** Result of one race. `raceName` may be unknown: the results page does not print it. */
const result = (runners, raceName) => {
  const r = runners[0];
  const who = names(runners.map((x) => `${link(`**${horseName(x.horse)}**`, x.horseUrl)} ${placing(x.place)}`));
  const detail = list(category(r.cat), distance(r.distance));
  return `🏁 Result: ${list(who, raceName, r.hippodrome, day(r.date))}.${detail ? ` ${detail}.` : ''} ${link('Race page', r.raceUrl)}`;
};

/** Tracking report of one race. */
const trackingReport = ({ horses, date, hippodrome, raceUrl, trackingUrl }) =>
  `📊 Tracking report: ${list(names(horses.map((h) => `**${horseName(h)}**`)), hippodrome, day(date))}. ${link('Report', trackingUrl)} · ${link('Race page', raceUrl)}`;

/** Declared runners, new entries and changes of status: one line per race. `status` writes each horse's own. */
const entry = (runners, status) => {
  const r = runners[0];
  const who = names(runners.map((x) => `${link(`**${horseName(x.horse)}**`, x.horseUrl)}${status ? ` (${status(x)})` : ''}`));
  const when = day(r.date) + (r.postTime ? ` at ${time(r.postTime)} Paris time` : '');
  const detail = list(category(r.cat), distance(r.dist));
  return `• ${list(who, link(r.race, r.raceUrl), r.track, when)}.${detail ? ` ${detail}.` : ''}`;
};

module.exports = { horseName, category, distance, day, time, placing, names, byRace, raceAlert, result, trackingReport, entry };
