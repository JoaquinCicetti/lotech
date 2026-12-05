# Changelog

A summary of each release, from the commit history of `main` and the [releases on GitHub](https://github.com/JoaquinCicetti/lotech/releases). Dates are when the release was published, in UTC.

## About the version numbers

- Each release is a Windows installer of the app, `Lotech-<version>-setup-x64.exe`. A release is built when the app changes.
- The version is `1.0.<n>`, where `<n>` is the number of commits in the repository when it was built. Numbers are skipped when a commit did not change the app.
- The firmware has no version of its own. It lives in the same repository and always prints `LOTECH Controller v1.0`. Load the firmware from the same commit as the app, see [Assembly and parts](../maintenance/assembly#firmware-upload).
- The releases have no notes. Everything below comes from the commit messages.

## 1.0.87 — 2026-12-05

**The app now shows and saves the scale's reading as the controller sends it**, without adjusting it. The weight filter added in 1.0.35 is gone.

Firmware fixes, found by reading the code. **They have not been tested on the machine.** See the test list in [Firmware](./firmware).

- An emergency blocks everything, and a reset clears a pause.
- The grinder stops when the elevator leaves the top.
- The wheel settings are kept after a restart, and settings are saved less often.
- `PROGRESS` is sent once per stage, and `STATUS` reports the pause and the emergency.
- Pausing a batch or switching to manual no longer corrupts it.
- A tare is reported only when it happened.
- One distance reading, or an old elevator position, is no longer trusted.

App fixes:

- One handle per port, failed writes are reported, and ports are opened one at a time.
- The app follows the firmware's new safety rules, notices when the controller restarts, and asks for the settings again after a restart.
- Unused files and dependencies removed.

Also: the simulator no longer looks like a restart when the app connects, and the safety, wiring and protocol pages were corrected after a review.

## 1.0.72 — 2026-12-05

The landing page and the simulator:

- The landing page explains how the machine works with its 3D model, opening on a covered machine.
- The simulator gets the cover, capping by hand and all 30 lights. The lights sit inside the cover.
- The cover is redrawn from the real case of the machine, with a visor, a control module with a live screen, and working buttons.

## 1.0.64 — 2026-12-04

- The docs credit Lotec for the machine, and ask readers to respect Lotec's intellectual property.

## 1.0.62 — 2026-12-04

- The site and the app match the logo.

## 1.0.61 — 2026-12-04

The first release after a year without one.

- **Operator screen redesigned** around the machine's status, alarms and safe controls.
- **Online simulator**: the app runs in the browser against a virtual controller.
- **Documentation site**, English and Spanish READMEs, and the MIT licence.
- Reset is allowed after a batch, an error or an emergency, and the elevator defaults are corrected.
- The 3D elevator follows the sensor reading, the solenoid plungers move, the jar gets its lid in the last stage, a built-in workbench replaces the desk model, and a modelled lab replaces the background photo.
- The simulator panel is in Spanish like the rest of the app.
- The site is published to GitHub Pages, and the Windows installer is built only when the app changes.

## 1.0.46 — 2025-11-28

- Sidebar styles fixed.

## 1.0.45 — 2025-11-15

- Longer maximum grinding time.

## 1.0.33 to 1.0.44 — 2025-11-08 to 2025-11-13

- **1.0.33** (2025-11-08): all settings are saved, the UI is reworked with a light theme, and the LEDs work.
- **1.0.34** (2025-11-10): the stage names match between the app and the controller.
- **1.0.35**: a configurable weight filter in the app. Removed in 1.0.87.
- **1.0.36**: camera views in the 3D scene.
- **1.0.37**: error compression, and helpers.
- **1.0.38**: wheel divisions fixed.
- **1.0.39**: layering of the batch dialog and camera fixes.
- **1.0.40**, **1.0.41**: a better scene and a background.
- **1.0.42**, **1.0.43** (2025-11-13): a more natural scene and better lighting.
- **1.0.44** (2025-11-13): camera positions and automatic connection fixed.

## 1.0.22 to 1.0.29 — 2025-09-25 to 2025-10-21

- **1.0.22** (2025-09-25): the first numbered release, built by a new workflow that publishes the installer.
- **1.0.23** (2025-09-25): docs updated.
- **1.0.24** (2025-10-09): higher maximum values for the settings sliders.
- **1.0.25** (2025-10-09): lower minimum dosing speed in the app.
- **1.0.26** (2025-10-17): the load cell works, with a filter and a dead zone.
- **1.0.28** (2025-10-18): a new distance sensor for the elevator.
- **1.0.29** (2025-10-21): external buttons, and the batch is recorded to a file.

## Before the first release — 2025-09-07 to 2025-09-24

- A first full prototype running in simulation mode, with a 3D model and animations.
- Settings, a full reset, and a test mode.
- Controller performance improved, a UI refactor, and manual mode.
- The display, and maximum running times for the hardware.
- The build workflow for the Windows app.

A release tagged `v`, with no number, was also published on 2025-09-25.
