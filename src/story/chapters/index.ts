import type { Chapter, ChapterId } from '../types';
import { ch01 } from './ch01-she-said-yes';
import { ch02 } from './ch02-lost-and-alone';
import { ch03 } from './ch03-birth-of-gamma-ray';
import { ch04 } from './ch04-escape-into-the-vacuum';
import { ch05 } from './ch05-goldilocks-zone';
import { ch06 } from './ch06-circle-of-life';
import { ch07 } from './ch07-a-planet-called-earth';
import { ch08 } from './ch08-dinosaurs-to-mammals';
import { ch09 } from './ch09-smartest-man';
import { ch10 } from './ch10-the-runaway-galaxies';
import { ch11 } from './ch11-war-within-the-universe';
import { ch12 } from './ch12-you-found-me';

/** The chapter registry, in display order. Display number = index + 1. Shared file. */
export const CHAPTERS: readonly Chapter[] = [
  ch01,
  ch02,
  ch03,
  ch04,
  ch05,
  ch06,
  ch07,
  ch08,
  ch09,
  ch10,
  ch11,
  ch12,
];

/** Finds a chapter by its stable id. */
export function chapterById(id: ChapterId): Chapter | undefined {
  return CHAPTERS.find((c) => c.id === id);
}

/** Display number (1-based) from registry order, or 0 if the id is not registered. */
export function displayNumber(id: ChapterId): number {
  return CHAPTERS.findIndex((c) => c.id === id) + 1;
}
