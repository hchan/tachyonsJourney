# Wait loops
Never write a bare shell `until`/`while ... sleep` loop: such loops can leak for hours when the awaited signal never comes. Use `run_in_background` (you are notified when it exits) or the Monitor tool. A PreToolUse hook blocks the pattern.
