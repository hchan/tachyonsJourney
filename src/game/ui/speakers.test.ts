import { describe, expect, it } from 'vitest';
import { speakerName } from './speakers';

describe('speakerName', () => {
  it('maps known ids to display names', () => {
    expect(speakerName('girl-tachyon')).toBe('Girl Tachyon');
    expect(speakerName('harry-and-helen')).toBe('Harry and Helen');
    expect(speakerName('tera')).toBe('Tera');
    expect(speakerName('ingrid')).toBe('Ingrid');
    expect(speakerName('molly')).toBe('Molly');
  });
  it('returns null for the narrator', () => {
    expect(speakerName('narrator')).toBeNull();
  });
  it('title-cases unknown ids', () => {
    expect(speakerName('space-cat')).toBe('Space Cat');
  });
});
