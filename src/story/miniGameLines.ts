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

/** Spin Pair (chapter 6 mini-game) sentences. */
export const SPIN_LINES = {
  watchHer: 'Watch her spin.',
  notQuiteReplay: 'Not quite. Watch her spin once more, then try again.',
  notQuiteRetry: 'Not quite. Pick Try again, or ask for an easier one.',
  matchedAll: 'You matched every spin!',
  roundComplete: 'Round complete!',
  ruleCopy: 'Her partner spins the same way. Yours is found in the same direction as hers.',
  ruleOpposite: 'Her partner spins the opposite way. When hers is up, yours is found down.',
} as const;

/** "Round 2 of 3. <rule>" */
export function spinRoundLine(round: number, total: number, rule: string): string {
  return `Round ${round} of ${total}. ${rule}`;
}

/** "Your turn: 4 moves. Give the linked spin for each one." */
export function spinYourTurnLine(moves: number): string {
  return `Your turn: ${moves} moves. Give the linked spin for each one.`;
}

/** "Move 2 of 4: UP" */
export function spinMoveLine(n: number, total: number, dirUpper: string): string {
  return `Move ${n} of ${total}: ${dirUpper}`;
}

/** "Good. 2 of 4." */
export function spinGoodLine(progress: number, total: number): string {
  return `Good. ${progress} of ${total}.`;
}

/** Star Kitchen (chapter 5 mini-game) sentences. */
export const KITCHEN_LINES = {
  tryAgain: 'No problem, try again! Pick two tiles that sit side by side.',
  tilePutBack: 'Tile put back. Pick any tile you like.',
} as const;

export function kitchenIntroLine(goal: number): string {
  return `Pick a tile, then one right beside it. They fuse: two small bits squeeze into one bigger bit. Make ${goal} helium-4.`;
}

export function kitchenPickedLine(described: string): string {
  return `Picked ${described}. Now pick a tile beside it.`;
}

/** The win line; the caller adds the fact text and tag. */
export function kitchenWonLine(factText: string, tagLower: string): string {
  return `You made enough helium-4! ${factText} (${tagLower} science)`;
}

export function kitchenGoalLine(made: number, goal: number): string {
  return `Helium-4 made: ${made} of ${goal}`;
}

/** Fossil Layers (chapter 8 mini-game) sentences. */
export const FOSSIL_LINES = {
  pickToStart: 'Pick a fossil to start.',
  freshStart: 'Fresh start. Pick a fossil, then a layer.',
  gotIt: 'You got it! Digging down through the layers...',
  stackedRight: 'You stacked them right! Here, the oldest fossils lie deepest.',
  layerNote: 'Rock layers are stacked like a sandwich.',
  liftHint: 'Pick a layer to lift its fossil back to the cards.',
  tryAgainTail: 'Pick Try again, or ask for an easier one.',
} as const;

export function fossilPickedLine(name: string): string {
  return `${name} picked. Now pick its layer.`;
}

export function fossilBackLine(name: string): string {
  return `${name} is back with the cards.`;
}

/** `lead` is empty or "<name> is back with the cards. ". */
export function fossilPlacedLine(lead: string, name: string, layer: number): string {
  return `${lead}${name} is in layer ${layer}. Pick the next fossil.`;
}

export function fossilMissHint(misplaced: number): string {
  return `Not quite. Lower rock layers are usually older, so ${misplaced === 1 ? 'one fossil needs' : `${misplaced} fossils need`} a new layer.`;
}

/** A layer button caption, e.g. "Layer 1, bottom: Trilobite". `where` is empty or ", bottom" / ", top". */
export function fossilLayerLabel(layer: number, where: string, what: string): string {
  return `Layer ${layer}${where}: ${what}`;
}

export function fossilFactLine(factText: string, tagLower: string): string {
  return `${factText} (${tagLower} science)`;
}

/** Ratio Mixer (chapter 9 mini-game) sentences. */
export const RATIO_LINES = {
  twiceStillBalances:
    'Twice as much of each still balances in this game. In real space, the push of dark energy is winning.',
  keysNote: 'Keys: M and N change the pull. E and R change the push. Enter = mix.',
  ruleNote:
    'In the real universe, dark matter to dark energy is close to 2 : 5. The balancing is a rule we made up for this game.',
} as const;

export function ratioBalancesLine(matter: number, energy: number): string {
  return `It balances! Now try again with ${matter} dark matter and ${energy} dark energy.`;
}

export function ratioCountsLine(
  matter: number,
  energy: number,
  max: number,
  round: number,
  rounds: number,
): string {
  return `Pull: ${matter}. Push: ${energy}. (Up to ${max} each.) Round ${round} of ${rounds}.`;
}

/** Platformer (Garry and Molly) sentences. */
export const PLATFORMER_LINES = {
  reachedTop: 'You reached the top ledge!',
  homeAtLast: 'Home at last. Well done!',
  oops: 'Oops! Back to the last ledge. Have another go.',
  goalUp: 'The goal is the last platform, marked with a flag.',
  goalHome: "Molly's home is marked with a flag.",
} as const;

/** Describes Garry's energy, not the child; owner to confirm the wording (filed in followups). */
export function platformerEnergyLine(phrase: string): string {
  return `Garry has lost some energy. He is now ${phrase}.`;
}

export function platformerStageLine(label: string): string {
  return `Garry is now: ${label}`;
}

/** "Ledge 2 of 5" going up, "Stop 2 of 5" going down. */
export function platformerLedgeLine(up: boolean, n: number, total: number): string {
  return `${up ? 'Ledge' : 'Stop'} ${n} of ${total}`;
}

/** Force game sentences. */
export const FORCE_LINES = {
  won: 'Yes! You found every push. Motors work just like this!',
} as const;

/** `lead` is empty or a short note that ends in a space. */
export function forceQuestionLine(
  lead: string,
  n: number,
  total: number,
  described: string,
): string {
  return `${lead}Question ${n} of ${total}. ${described}`;
}

export function forceProgressLine(found: number, total: number): string {
  return `Pushes found: ${found} of ${total}`;
}

/** Timing Ring sentences. */
export function timingOnTimeLine(onTime: number, total: number): string {
  return `On time! ${onTime} of ${total}. The lit path gets shorter.`;
}

export function timingProgressLine(onTime: number, total: number): string {
  return `Good taps: ${onTime} of ${total}`;
}

/** Star Barcode sentences. */
export const BARCODE_LINES = {
  pickFirst: 'Pick at least one element first, then press Check.',
  won: 'Yes! Those elements make the barcode. Starlight told you some of what the star is made of.',
} as const;

export function barcodeRoundTwoLine(elements: number): string {
  return `Well done! Round 2 has a busier star, made of ${elements} elements. Pick its matches, then press Check.`;
}

/** String game: the visible skip caption, e.g. "S Skip the tugs". */
export function stringSkipVisibleLine(label: string): string {
  return `S ${label}`;
}

/** Redshift game: the round read-out, e.g. "Round 1 of 2". */
export function redshiftRoundLine(round: number): string {
  return `Round ${round} of 2`;
}
