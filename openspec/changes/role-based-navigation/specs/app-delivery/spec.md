# Spec Delta

## MODIFIED Requirements

### Requirement: Deep links keep working
The app SHALL read the personal token and optional page from the address (`?t=` and `?tab=`) at start. Pages are switched with a bottom menu listing only the pages of the person's roles: `koreksi` (ustadz), `latihan` (participant), `kelas` (everyone) and `admin` (Atur, admin). The app opens on the first page of that menu. `pekan` and `sumber` are not in the menu.

#### Scenario: Personal link
- **WHEN** a participant opens the app with a known token
- **THEN** the app opens as that person on the first page of their menu

#### Scenario: Ustadz opens on Koreksi
- **WHEN** the ustadz opens the app
- **THEN** the page shown is `koreksi`, with `Koreksi` first in the menu

#### Scenario: Unknown token
- **WHEN** the app opens with an unknown token
- **THEN** it shows "Tautan tidak dikenal." and no data

#### Scenario: Tab not allowed
- **WHEN** the address asks for a page the person's role does not have
- **THEN** the app ignores it and shows the first page of their menu

#### Scenario: Pages outside the menu
- **WHEN** the address asks for `sumber`, or `pekan` as the ustadz
- **THEN** that page opens even though it is not in the menu

## ADDED Requirements

### Requirement: Menu shows pending corrections
The `Koreksi` menu item SHALL show the number of today's submissions that have no correction yet, and SHALL show nothing when that number is zero.

#### Scenario: Submissions waiting
- **WHEN** 3 of today's submissions have no correction
- **THEN** the `Koreksi` menu item shows 3

#### Scenario: All corrected
- **WHEN** every submission of today has a correction
- **THEN** the `Koreksi` menu item shows no number
