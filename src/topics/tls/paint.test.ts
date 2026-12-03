import { describe, expect, it } from 'vitest';
import { colourOf, mix, samePaint } from './paint';

const YELLOW = ['#f5d142'];
const RED = ['#e4572e'];
const BLUE = ['#2e86de'];

describe('paint mixing (Diffie-Hellman picture)', () => {
  const alicePublic = mix(YELLOW, RED);
  const bobPublic = mix(YELLOW, BLUE);

  it('gives Alice and Bob the same shared colour', () => {
    const aliceShared = mix(bobPublic, RED);
    const bobShared = mix(alicePublic, BLUE);
    expect(samePaint(aliceShared, bobShared)).toBe(true);
    expect(colourOf(aliceShared)).toBe(colourOf(bobShared));
  });

  it('leaves an eavesdropper with a different colour', () => {
    const eve = mix(alicePublic, bobPublic);
    expect(samePaint(eve, mix(alicePublic, BLUE))).toBe(false);
  });

  it('averages colours', () => {
    expect(colourOf(mix(['#000000'], ['#ffffff']))).toBe('#808080');
  });
});
