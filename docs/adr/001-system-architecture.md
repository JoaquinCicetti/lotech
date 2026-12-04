# ADR-001: System architecture

**Status:** accepted. Translated from Spanish.

## Context

The machine has to take a batch of pills from loading to a closed jar, weigh each pill, and let an operator watch and control the process. The operators are not programmers.

## Decision

Split the system in two:

- **An Arduino controller** handles everything that depends on timing or safety: motors, solenoids, sensors and emergency stops.
- **A desktop app** handles everything the operator sees: live status, controls, records and reports.

They talk over USB serial.

## Consequences

- The machine's behaviour does not depend on the computer keeping up.
- Each side can be developed and tested without the other. The online simulator relies on this.
- There are two codebases, and a protocol between them that has to be kept in step.
- The system depends on the USB connection.
