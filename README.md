# timecard-math

**Free time card calculator for Node.js and the command line.** Add up clock-in and clock-out
times, unpaid breaks, overnight shifts, daily and weekly overtime and gross pay. TypeScript
types included, zero runtime dependencies.

This is the calculation engine behind **[PunchWise](https://punchwise.xyz)**, the free,
privacy-first [time card calculator](https://punchwise.xyz) that turns your hours into a
signed timesheet PDF in the browser.

## Try it in 5 seconds

```bash
npx timecard-math 8:30a-5p 8:30a-6:30p 9-5 9-5 "9-12,1p-7:30p" --break 30 --rate 22.50
```

```text

  Day 1   8:30am–5:00pm                        8:00 (8.00 h)
  Day 2   8:30am–6:30pm                        9:30 (9.50 h)
  Day 3   9:00am–5:00pm                        7:30 (7.50 h)
  Day 4   9:00am–5:00pm                        7:30 (7.50 h)
  Day 5   9:00am–12:00pm, 1:00pm–7:30pm        9:00 (9.00 h)
  ────────────────────────────────────────────────────────────
  Total worked                                41:30 (41.50 h)
  Breaks deducted                              2:30
  Regular                                     40:00 (40.00 h)
  Overtime (1.5x)                              1:30 (1.50 h)
  ────────────────────────────────────────────────────────────
  Gross pay                                    $950.63
  regular $900.00 · overtime $50.63

  Send a signed timesheet PDF to your boss: https://punchwise.xyz
```

Each argument is one day. Split shifts go in one argument, separated by commas. Times can be
typed the way people type them: `9`, `930`, `9:30`, `5p`, `5:30pm` or `17:30`. AM and PM
are worked out from the other end of the shift, and a shift that ends before it starts counts
as overnight.

| Option | What it does |
|---|---|
| `--break <min>` | Unpaid break per day, in minutes |
| `--rate <n>` | Hourly pay rate, to work out gross pay |
| `--ot-rate <n>` | Overtime hourly rate (default: rate x 1.5) |
| `--ot weekly40` | US federal (FLSA) rule: over 40 hours a week at 1.5x. The default |
| `--ot daily8` | California-style rule: over 8h a day or 40h a week at 1.5x, over 12h a day at 2x |
| `--ot none` | No overtime |
| `--round <min>` | Round each clock time to the nearest 5, 6, 10 or 15 minutes |
| `--json` | Print the full result as JSON |

## Use it as a library

```bash
npm install timecard-math
```

```ts
import { computePeriod, PRESETS, formatHM } from 'timecard-math';

const days = [
  { date: '2026-12-07', pairs: [{ start: '08:30', end: '17:00' }], breakMin: 30 },
  { date: '2026-12-08', pairs: [{ start: '07:00', end: '11:00' }, { start: '12:00', end: '21:00' }], breakMin: 0 },
];

const result = computePeriod(days, PRESETS.daily8, 22.5);
formatHM(result.total.worked); // "21:00"
result.total;  // { regular, overtime, double, worked, breaks } in minutes
result.pay;    // { regular, overtime, double, total } in dollars
```

Main exports:

| Function | Purpose |
|---|---|
| `computePeriod(days, rule, rate?, rounding?, otRate?)` | Hours, overtime and pay for a pay period (every 7 days is one workweek) |
| `splitWeek(dayTotals, rule)` | Split one workweek's daily minutes into regular, overtime and double time |
| `dayMinutes(day, rounding?)`, `pairMinutes(pair, rounding?)` | Minutes worked for a day or a single in/out pair |
| `parseTimeInput(raw, clock?, prefer?)` | Read loose input such as `930`, `5p`, `17:30` into `HH:MM` |
| `guessMeridiem(raw, role, other)`, `flipMeridiem(value)` | AM/PM handling for ambiguous times |
| `formatHM(min)`, `formatDecimal(min)` | `495` → `8:15` and `8.25` |
| `roundTo(min, increment)` | Time clock rounding to the nearest increment |
| `PRESETS` | `weekly40`, `daily8` and `none` overtime rules |

## Need a signed timesheet?

[PunchWise](https://punchwise.xyz) does everything this package does, plus:

- weekly and biweekly time cards with a running total
- a signature pad and a printable or shareable **timesheet PDF**
- a share link and CSV export for your manager or payroll
- all in the browser, with no sign-up and nothing uploaded

## Accuracy

Overtime law varies by state and by job. The `daily8` preset follows the common California
pattern, but some states and union contracts have other rules. Check with your employer or your
state labor department. This package does arithmetic, not legal or payroll advice.

## Contributing

Issues and pull requests are welcome. Run `npm install`, `npm test` and `npm run build`.

## License

[MIT](LICENSE) © PunchWise. If you use this in a product, a link back to
[punchwise.xyz](https://punchwise.xyz) is appreciated.
