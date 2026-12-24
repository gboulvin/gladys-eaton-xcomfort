# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-15

### Added

- First version of the Eaton xComfort integration, created from the Gladys JavaScript template.
- Local connection to the xComfort Bridge (address and authentication key), with automatic reconnection and a "Test the connection" button.
- Discovery and control of switching actuators, dimmers, and room temperature/humidity sensors.
- Scene trigger "Bridge status changed", scene actions "Switch everything off" and "Reconnect to the bridge", and a dashboard widget for the bridge.
- Documentation and manifest texts in English, French, German and Spanish, and a cover image.

### Changed

- The Gladys SDK is already at its latest version (0.16.1): no upgrade needed.

### Removed

- The template demo devices, weather example, scene trigger, scene action and widget.

[Unreleased]: https://github.com/gboulvin/gladys-eaton-xcomfort/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-eaton-xcomfort/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-eaton-xcomfort/releases/tag/v1.1.0
