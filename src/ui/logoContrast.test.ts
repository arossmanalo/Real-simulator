import { describe, expect, it } from 'vitest';
import { lightenForDarkGround } from './logoContrast';

type Pixel = [number, number, number, number];

function image(pixels: Pixel[]): Uint8ClampedArray {
  return new Uint8ClampedArray(pixels.flat());
}

const WHITE: Pixel = [255, 255, 255, 255];
const BLACK: Pixel = [10, 10, 10, 255];
const ORANGE: Pixel = [255, 128, 0, 255];
const YELLOW: Pixel = [255, 235, 0, 255];
const CLEAR: Pixel = [0, 0, 0, 0];

describe('lightenForDarkGround', () => {
  it('turns the dark ink of a mostly dark logo light and keeps its colour', () => {
    const px = image([BLACK, BLACK, BLACK, ORANGE]);
    expect(lightenForDarkGround(px, 2, 2)).toBe(true);
    expect([...px.slice(0, 3)]).toEqual([0xf4, 0xf5, 0xf7]);
    expect([...px.slice(12, 16)]).toEqual(ORANGE);
  });

  it('keeps a deep colour such as a dark blue', () => {
    const blue: Pixel = [40, 55, 220, 255];
    const px = image([blue, blue, blue, BLACK]);
    expect(lightenForDarkGround(px, 2, 2)).toBe(false);
    expect([...px.slice(0, 4)]).toEqual(blue);
  });

  it('leaves a bright logo with some black detail alone', () => {
    const px = image([YELLOW, YELLOW, YELLOW, BLACK]);
    expect(lightenForDarkGround(px, 2, 2)).toBe(false);
    expect([...px.slice(12, 16)]).toEqual(BLACK);
  });

  it('cuts out a white box and then lightens the dark logo inside it', () => {
    const px = image([WHITE, WHITE, WHITE, WHITE, BLACK, WHITE, WHITE, WHITE, WHITE]);
    expect(lightenForDarkGround(px, 3, 3)).toBe(true);
    expect(px[3]).toBe(0);
    expect([...px.slice(16, 20)]).toEqual([0xf4, 0xf5, 0xf7, 255]);
  });

  it('keeps white inside a logo whose corners are clear', () => {
    const px = image([CLEAR, WHITE, CLEAR, CLEAR]);
    expect(lightenForDarkGround(px, 2, 2)).toBe(false);
    expect(px[7]).toBe(255);
  });
});
