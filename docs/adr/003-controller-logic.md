# ADR-003: Controller logic

**Status:** accepted. Translated from Spanish.

## Context

The controller has to follow the physical process step by step. The logic should be predictable, and easy to follow in both the firmware and the app.

## Decision

Use a finite state machine with one state per physical stage, numbered 0 to 8, written as a `switch` statement. Each state has actions on entry and a condition to leave: a sensor, a timer, or both. All times can be changed from the app.

[How the machine works](../guide/how-it-works) describes the stages. The implementation adds an `ERROR` state for when the elevator does not arrive.

## Alternatives

- **Generic states** such as `IDLE` and `RUNNING`: more abstract, but further from what the machine is doing.
- **A plain sequence with no states**: quick to write, hard to debug and extend.

## Consequences

- What the code is doing matches what you can see the machine doing.
- It is easy to simulate.
- There are more states, and the times need tuning.
