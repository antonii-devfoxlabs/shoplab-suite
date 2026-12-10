import { randomInt } from "node:crypto";

// Random numbers that come from a seed: the same seed gives the same
// numbers, in the same order, on every machine. Math.random() takes no
// seed, so a red it caused cannot be made again (lesson 2.5.4).
export type Random = {
  readonly seed: number;
  // A whole number from lowest to highest, both included
  integer(lowest: number, highest: number): number;
};

// A new seed for a run that names none: a whole number from 0 up to,
// but not including, 2 to the power of 32
export function newSeed(): number {
  return randomInt(2 ** 32);
}

export function randomFrom(seed: number): Random {
  let state = seed;
  // The next number from 0 up to, but not including, 1. The lines mix
  // the state's bits (an algorithm called Mulberry32); all that matters
  // here is that they use nothing but the state, so a seed decides every
  // number that follows it.
  function next() {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  }
  return {
    seed,
    integer(lowest, highest) {
      return lowest + Math.floor(next() * (highest - lowest + 1));
    },
  };
}
