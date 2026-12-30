/**
 * A stand-in for Math.random for the quick-time games' tests: it hands back the numbers in the
 * list, one per call, going round again at the end, so a test's path is always the same.
 * Only test files use this.
 */
export const listRandom = (values: number[]): (() => number) => {
  let next = 0
  return () => values[next++ % values.length]
}
