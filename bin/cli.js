#!/usr/bin/env node
// timecard-math: add up a time card from the command line.
// Zero dependencies. Signed timesheet PDFs and the full calculator: https://punchwise.xyz

import { readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  PRESETS, computePeriod, formatHM, formatDecimal, parseTimeInput, guessMeridiem, parseTime,
} from '../dist/index.js';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const SITE = 'https://punchwise.xyz';

const HELP = `
timecard-math v${pkg.version}
Add up hours worked, breaks, overtime and pay from clock-in / clock-out times.

Usage
  npx timecard-math <day> [<day> ...] [options]

  Each <day> is one or more shifts, separated by commas: "9-5:30" or "8a-12p,1p-5:15p".
  Times can be typed loosely: 9, 930, 9:30, 5p, 5:30pm, 17:30. Overnight shifts work.

Examples
  npx timecard-math 9-5 9-5 9-5 9-5 9-5
  npx timecard-math 8:30a-5p 8:30a-6:30p 9-5 --break 30 --rate 22.50
  npx timecard-math "7a-11a,12p-7p" 7-3 --ot daily8 --rate 30
  npx timecard-math 22:00-06:00 --rate 18 --json

Options
  --break <min>     Unpaid break per day, in minutes (default 0)
  --rate <n>        Hourly pay rate, to work out gross pay
  --ot-rate <n>     Overtime hourly rate (default: rate x 1.5)
  --ot <rule>       weekly40 (default, US federal FLSA), daily8 (California style:
                    over 8h/day and 40h/week at 1.5x, over 12h/day at 2x) or none
  --round <min>     Round each clock time to the nearest 5, 6, 10 or 15 minutes
  --json            Print the full result as JSON
  -h, --help        Show this help
  -v, --version

Every 7 days count as one workweek. Signed timesheet PDFs, biweekly periods and
sharing with your boss: ${SITE}
`;

const color = process.stdout.isTTY && !process.env.NO_COLOR;
const c = (code) => (s) => (color ? `\x1b[${code}m${s}\x1b[0m` : String(s));
const bold = c(1), dim = c(2), green = c(32), cyan = c(36), yellow = c(33);

/** Parse "9-5:30" into { start, end } as "HH:MM", guessing AM/PM the way the web app does. */
export function parseShift(text) {
  const parts = String(text).trim().split(/\s*(?:-|–|—|\bto\b)\s*/i).filter(Boolean);
  if (parts.length !== 2) return null;
  const [rawIn, rawOut] = parts;
  const inA = parseTimeInput(rawIn, 12, 'am');
  const outA = parseTimeInput(rawOut, 12, 'am');
  if (!inA || !outA) return null;
  let start = inA.value, end = outA.value;
  if (inA.ambiguous) start = parseTimeInput(rawIn, 12, guessMeridiem(rawIn, 'in', outA.ambiguous ? '' : end)).value;
  if (outA.ambiguous) end = parseTimeInput(rawOut, 12, guessMeridiem(rawOut, 'out', start)).value;
  return { start, end };
}

function parseArgs(argv) {
  const opts = { break: 0, rate: null, otRate: null, ot: 'weekly40', round: 0, json: false, help: false, version: false, days: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const val = () => argv[++i];
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '-v' || a === '--version') opts.version = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--break') opts.break = Number(val());
    else if (a === '--rate') opts.rate = Number(String(val()).replace(/[$,]/g, ''));
    else if (a === '--ot-rate') opts.otRate = Number(String(val()).replace(/[$,]/g, ''));
    else if (a === '--ot') opts.ot = val();
    else if (a === '--round') opts.round = Number(val());
    else if (a.startsWith('--')) throw new Error(`Unknown option ${a}`);
    else opts.days.push(a);
  }
  return opts;
}

const to12 = (hhmm) => {
  const m = parseTime(hhmm);
  const h = Math.floor(m / 60), mm = String(m % 60).padStart(2, '0');
  return `${((h + 11) % 12) + 1}:${mm}${h < 12 ? 'am' : 'pm'}`;
};
const money = (n) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function run(argv) {
  const opts = parseArgs(argv);
  if (opts.help) return void process.stdout.write(HELP);
  if (opts.version) return void console.log(pkg.version);
  if (!opts.days.length) { process.stdout.write(HELP); process.exitCode = 1; return; }
  const rule = PRESETS[opts.ot];
  if (!rule) throw new Error(`--ot must be weekly40, daily8 or none (got "${opts.ot}")`);
  if (!(opts.break >= 0)) throw new Error('--break must be a number of minutes');

  const days = opts.days.map((text, i) => {
    const pairs = text.split(',').map((s) => {
      const p = parseShift(s);
      if (!p) throw new Error(`Could not read the shift "${s}" (day ${i + 1}). Try something like 9-5:30 or 8:30am-5pm.`);
      return p;
    });
    return { date: `Day ${i + 1}`, pairs, breakMin: opts.break };
  });
  const res = computePeriod(days, rule, opts.rate, opts.round || 0, opts.otRate);

  if (opts.json) {
    console.log(JSON.stringify({ rule: opts.ot, input: days, ...res }, null, 2));
    return;
  }

  console.log('');
  days.forEach((d, i) => {
    const shifts = d.pairs.map((p) => `${to12(p.start)}–${to12(p.end)}`).join(', ');
    const r = res.days[i];
    console.log(`  ${dim(d.date.padEnd(7))} ${shifts.padEnd(34)} ${bold(formatHM(r.worked).padStart(6))} ${dim(`(${formatDecimal(r.worked)} h)`)}`);
  });
  const t = res.total;
  console.log(dim('  ' + '─'.repeat(60)));
  console.log(`  ${'Total worked'.padEnd(42)} ${bold(formatHM(t.worked).padStart(6))} ${dim(`(${formatDecimal(t.worked)} h)`)}`);
  if (t.breaks) console.log(`  ${dim('Breaks deducted'.padEnd(42))} ${formatHM(t.breaks).padStart(6)}`);
  console.log(`  ${'Regular'.padEnd(42)} ${formatHM(t.regular).padStart(6)} ${dim(`(${formatDecimal(t.regular)} h)`)}`);
  if (t.overtime || opts.ot !== 'none') console.log(`  ${'Overtime (1.5x)'.padEnd(42)} ${formatHM(t.overtime).padStart(6)} ${dim(`(${formatDecimal(t.overtime)} h)`)}`);
  if (t.double) console.log(`  ${'Double time (2x)'.padEnd(42)} ${formatHM(t.double).padStart(6)} ${dim(`(${formatDecimal(t.double)} h)`)}`);
  if (res.pay) {
    console.log(dim('  ' + '─'.repeat(60)));
    console.log(`  ${bold('Gross pay'.padEnd(42))} ${green(bold(money(res.pay.total).padStart(9)))}`);
    console.log(dim(`  regular ${money(res.pay.regular)} · overtime ${money(res.pay.overtime)}${res.pay.double ? ` · double ${money(res.pay.double)}` : ''}`));
  }
  for (const w of res.warnings) console.log(yellow(`  ! ${w}`));
  console.log('\n' + dim('  Send a signed timesheet PDF to your boss: ') + cyan(SITE) + '\n');
}

let isMain = false;
try { isMain = realpathSync(process.argv[1]) === fileURLToPath(import.meta.url); } catch {}
if (isMain) {
  try { run(process.argv.slice(2)); }
  catch (e) { console.error(`timecard-math: ${e.message}`); process.exitCode = 1; }
}
