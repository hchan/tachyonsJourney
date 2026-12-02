/** Player-facing text for the Fusion and Zone Band mini-games. Pure data: scenes import it. */

export const FUSION_LINES = {
  firstJoin:
    'Fusion! Harry and Helen joined into heavy hydrogen and let out a burst of energy. A few more joins after this one make helium.',
  won: "Fusion again! Harry and Helen's heavy hydrogen grabbed one more hydrogen and made light helium, with another burst of energy.",
  launchHarry: 'Launch Harry',
  launchHelen: 'Launch Helen',
  launchHeavyHydrogen: 'Launch heavy hydrogen',
  launchNewHydrogen: 'Launch new hydrogen',
  groupLabel: 'Fusion game. Press H for Harry and L for Helen.',
} as const;

export const ZONE_LINES = {
  roundTwo: 'Well held! One more hold: the planet drifts faster this time.',
  towardStar: 'Toward star',
  awayFromStar: 'Away from star',
  weaker: 'Weaker',
  stronger: 'Stronger',
  shoot: 'Shoot',
  inTheZone: 'In the zone',
  won: 'You found the Goldilocks Zone!',
} as const;

/** The strength read-out, e.g. "Strength 5 of 15". */
export function zoneStrengthLine(strength: number, max: number): string {
  return `Strength ${strength} of ${max}`;
}
