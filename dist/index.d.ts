/**
 * Pure time-card arithmetic. Everything is in whole minutes.
 * Times are "HH:MM" 24-hour strings, as produced by <input type="time">.
 */
export type Pair = {
    start: string;
    end: string;
};
export type Day = {
    date: string;
    pairs: Pair[];
    breakMin: number;
};
export type OvertimeRule = {
    /** Hours per workweek after which overtime applies (null = no weekly rule). */
    weeklyHours: number | null;
    /** Hours per day after which overtime applies (null = no daily rule). */
    dailyHours: number | null;
    /** Hours per day after which double time applies (null = none). */
    dailyDoubleHours: number | null;
    otMultiplier: number;
    dtMultiplier: number;
};
export type OvertimePreset = 'weekly40' | 'daily8' | 'none' | 'custom';
export declare const PRESETS: Record<Exclude<OvertimePreset, 'custom'>, OvertimeRule>;
/** Parse "HH:MM" (24h) to minutes after midnight, or null if empty/invalid. */
export declare function parseTime(s: string | undefined | null): number | null;
export declare function toTimeString(min: number): string;
/** Round minutes-after-midnight to the nearest increment (0 = no rounding). Halves round up. */
export declare function roundTo(min: number, increment: number): number;
/**
 * Minutes worked between two times. An end time at or before the start is
 * treated as the next day (overnight shift), except identical times, which count as 0.
 */
export declare function pairMinutes(p: Pair, rounding?: number): number | null;
export type DayResult = {
    worked: number;
    gross: number;
    incomplete: boolean;
    breakExceeds: boolean;
};
export declare function dayMinutes(day: Day, rounding?: number): DayResult;
export type Split = {
    regular: number;
    overtime: number;
    double: number;
};
/**
 * Split one workweek (up to 7 day totals, in minutes, in calendar order) into
 * regular / overtime / double-time minutes.
 * Daily rules are applied first; then any regular minutes above the weekly
 * threshold become overtime.
 */
export declare function splitWeek(dayTotals: number[], rule: OvertimeRule): Split;
export type PeriodResult = {
    days: DayResult[];
    weeks: Split[];
    total: Split & {
        worked: number;
        breaks: number;
    };
    pay: {
        regular: number;
        overtime: number;
        double: number;
        total: number;
    } | null;
    warnings: string[];
};
/** Days are split into workweeks of 7 in order (biweekly = 2 weeks). */
export declare function computePeriod(days: Day[], rule: OvertimeRule, rate: number | null, rounding?: number, otRate?: number | null): PeriodResult;
export declare function round2(n: number): number;
/** 495 -> "8:15" */
export declare function formatHM(min: number): string;
/** 495 -> "8.25" */
export declare function formatDecimal(min: number, places?: number): string;
/** Display a "HH:MM" string in 12h or 24h style. */
export declare function displayTime(s: string, clock: 12 | 24): string;
/** 24h "HH:MM" -> military "HHMM" */
export declare function toMilitary(s: string): string | null;
/** Accepts "0730", "730", "07:30", "7:30" (24h) -> minutes, or null. */
export declare function parseMilitary(s: string): number | null;
/** Accepts "7:30 PM", "7pm", "12:05am", "7:30" (assumed as typed, 24h if no suffix). */
export declare function parse12h(s: string): number | null;
/** Decimal hours <-> minutes */
export declare function decimalToMinutes(dec: number): number;
/** Parse "7:45", "7h 45m", "7.75", "45" (minutes if minutesOnly) to minutes. */
export declare function parseDuration(s: string): number | null;
/** ISO date helpers (local calendar dates, no time zone drift). */
export declare function addDays(iso: string, n: number): string;
export declare function weekday(iso: string): number;
/** Most recent date on or before `iso` that falls on `weekStart` (0=Sun). */
export declare function startOfWeek(iso: string, weekStart: number): string;
export declare const WEEKDAYS: string[];
export declare function formatDate(iso: string, style?: 'short' | 'long'): string;
export declare function todayISO(): string;
export declare function nowHHMM(): string;
export type ParsedTime = {
    value: string;
    ambiguous: boolean;
};
/**
 * Parse what people actually type into a time box: "9", "930", "9:30", "9.30",
 * "5p", "5:30 pm", "1730", "0730", "12a".
 * - An am/pm suffix, an hour of 0 or 13-23, or a leading zero ("0930") is unambiguous.
 * - In 24-hour mode a bare hour is read literally.
 * - In 12-hour mode a bare 1-12 hour is AMBIGUOUS: it is resolved with `prefer`
 *   and flagged, so the UI can show the interpretation and let the user flip it.
 * Returns null for anything invalid.
 */
export declare function parseTimeInput(raw: string, clock?: 12 | 24, prefer?: 'am' | 'pm'): ParsedTime | null;
/** Best AM/PM guess for an ambiguous entry, given the other end of the shift. */
export declare function guessMeridiem(raw: string, role: 'in' | 'out', other: string): 'am' | 'pm';
/** Swap AM <-> PM on a "HH:MM" value. */
export declare function flipMeridiem(value: string): string;
