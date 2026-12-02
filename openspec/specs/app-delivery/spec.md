# app-delivery Specification

## Purpose

Defines how Kelas Arab reaches the 7 participants' phones: as static files rendered in the browser, installable, with deep links and push handling, and without shipping secrets or copyrighted material.

## Requirements

### Requirement: Client-rendered static delivery
The app SHALL be delivered as static files and render only in the browser; no page SHALL be rendered by a server.

#### Scenario: Production build
- **WHEN** the production build runs
- **THEN** it outputs only static files that any static host can serve, with no server code

#### Scenario: Unknown path
- **WHEN** a phone opens a path that has no file
- **THEN** the app's entry page is served and the app starts

### Requirement: Deep links keep working
The app SHALL read the personal token and optional tab from the address (`?t=` and `?tab=`) at start, as it does today.

#### Scenario: Personal link
- **WHEN** a participant opens the app with a known token
- **THEN** the app opens as that person on their first allowed tab

#### Scenario: Unknown token
- **WHEN** the app opens with an unknown token
- **THEN** it shows "Tautan tidak dikenal." and no data

#### Scenario: Tab not allowed
- **WHEN** the address asks for a tab the person's role does not have
- **THEN** the app ignores the tab and shows their first allowed tab

### Requirement: Behavior and look unchanged
The migrated app SHALL keep every screen, rule and Indonesian text of the current app, including all participant, ustadz and admin flows.

#### Scenario: Existing tests
- **WHEN** the automated tests run
- **THEN** all 24 existing tests pass without changes to what they assert

#### Scenario: Recording flow
- **WHEN** a participant records, listens, sends and plays the joint conversation on a 390px screen
- **THEN** it works as before the migration

### Requirement: Installable with push handling
The app SHALL stay installable to the home screen and SHALL still show a notification for every push message it receives.

#### Scenario: Push received
- **WHEN** the browser delivers a push message
- **THEN** a notification is shown and tapping it opens the app

#### Scenario: Service worker scope
- **WHEN** the app is served from the site root
- **THEN** the service worker and manifest are reachable at the root and cache nothing

### Requirement: No secrets or restricted material in the repo
The repo and the build output SHALL NOT contain private keys, tokens, ABY PDF pages or audio.

#### Scenario: Build output scan
- **WHEN** the build output and tracked files are searched for the private VAPID key, `.env` content, PDFs and audio files
- **THEN** none are found
