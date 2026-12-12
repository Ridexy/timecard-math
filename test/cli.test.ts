import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';

const cli = (...args: string[]) => execFileSync('node', ['bin/cli.js', ...args], { encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } });

describe('cli', () => {
  it('adds up a week with breaks and pay', () => {
    const out = cli('9-5', '9-5', '9-5', '9-5', '9-12,1p-7:30p', '--break', '30', '--rate', '22.50');
    expect(out).toContain('39:00');
    expect(out).toContain('$877.50');
  });
  it('applies daily overtime and double time', () => {
    const json = JSON.parse(cli('7a-11a,12p-9p', '7-3', '--ot', 'daily8', '--rate', '30', '--json'));
    expect(json.total).toMatchObject({ regular: 960, overtime: 240, double: 60 });
    expect(json.pay.total).toBe(720);
  });
  it('handles overnight shifts', () => {
    const json = JSON.parse(cli('22:00-06:00', '--json'));
    expect(json.total.worked).toBe(480);
  });
  it('fails clearly on a bad shift', () => {
    expect(() => cli('9-xx')).toThrow();
  });
});
