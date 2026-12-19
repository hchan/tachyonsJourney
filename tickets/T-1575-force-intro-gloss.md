---
id: T-1575
title: Force intro explains "field"; hint gives the finger trick once
kind: content
chapter: 9
status: ready
priority: normal
size: XS
model: sonnet
parent: none
depends: [T-1573]
files: [src/story/chapters/ch09-smartest-man.ts, src/story/chapters/ch09-force-text.test.ts]
---
## Goal
The tone check of T-1567/T-1573 found that the ch09 force `intro` uses "field" and "N to S" without a gloss, runs to 41 words, and the `hint` repeats it word for word. Recommended wording (owner may veto; "invisible" stays out of the intro, per T-1567):
- intro: "A current is electricity flowing along a wire. A magnet has a field, a push that reaches out all around it. Near a magnet, the magnet's field pushes the wire!"
- hint: "No worries, try again! Make a corner with your left hand. Pointer: field, N to S. Middle: current. Thumb: which way the wire moves."
Science tag unchanged (established, Fleming's left-hand rule).
## Acceptance
- Fails first: ch09-force-text.test.ts checks the intro is 35 words or fewer and does not contain "Make a corner", and the hint contains "Thumb: which way the wire moves". Existing checks (no "invisible", "the magnet's field", hint 30 words or fewer) stay.
- The gate is green.
