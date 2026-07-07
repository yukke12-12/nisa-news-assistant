/**
 * テスト用アサート（node:assertの薄いラッパ）。
 * この環境では jsr.io が利用できないため @std/assert の代わりに使う。
 */
import { deepStrictEqual, ok, rejects } from 'node:assert/strict';

export function assertEquals<T>(actual: T, expected: T, msg?: string): void {
  deepStrictEqual(actual, expected, msg);
}

export function assert(condition: unknown, msg?: string): asserts condition {
  ok(condition, msg);
}

export function assertStringIncludes(actual: string, expected: string, msg?: string): void {
  ok(
    actual.includes(expected),
    msg ?? `expected string to include "${expected}"`,
  );
}

export async function assertRejects(fn: () => Promise<unknown>, msg?: string): Promise<void> {
  await rejects(fn, msg);
}
