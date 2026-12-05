# Spec Delta

## Purpose

Defines what the production database contains on day one (the real roster and class settings), how it is loaded safely, and what is deliberately left empty so it fills from real use.

## ADDED Requirements

### Requirement: Real roster
The production database SHALL start with exactly 8 people: 7 participants (1 akhwat, 6 ikhwan) and 1 ustadz. One ikhwan participant SHALL also be the admin. The ustadz SHALL be neither participant nor admin and SHALL have no gender.

#### Scenario: Roles after seeding
- **WHEN** the seed has run
- **THEN** exactly one person holds the admin role (also a participant), exactly one holds the ustadz role only, and the other six are participants only

#### Scenario: Akhwat flag
- **WHEN** the seed has run
- **THEN** the one akhwat participant is marked akhwat, so the hard recording-privacy rule applies to her recordings from the first submission

### Requirement: Roster stays out of the repository
The real names, genders and time zones SHALL be read from a private file that is not tracked by git. The tracked repository SHALL contain only invented names.

#### Scenario: Repository scan
- **WHEN** tracked files are searched for the real participants' names
- **THEN** none are found

#### Scenario: Missing roster file
- **WHEN** the seed is started and the private roster file does not exist
- **THEN** it stops with an error and changes nothing

### Requirement: Per-person time zone and reminder time
Each seeded person SHALL have their own time zone, taken from the roster: all in Asia/Jakarta except one ikhwan participant in Asia/Seoul. Every participant SHALL have a reminder time of 05:00 in their own zone; the ustadz SHALL have none.

#### Scenario: Seoul participant's day
- **WHEN** it is 23:00 on a given date in Asia/Jakarta
- **THEN** the participant in Asia/Seoul is already on the next date and sees the next day's slice, while the others still see today's

#### Scenario: Ustadz reminder
- **WHEN** reminders become due
- **THEN** none is due for the ustadz

### Requirement: Class settings seeded
The seed SHALL set the daily slice size to 8 lines (4 question-answer pairs).

#### Scenario: Default slice size
- **WHEN** the admin opens the Atur screen after seeding
- **THEN** the slice size shows 8 lines and can be changed

### Requirement: Personal links issued once
The seed SHALL issue one random personal-link token per person and SHALL show each raw link only once, to the operator running the seed.

#### Scenario: Seed output
- **WHEN** the seed finishes
- **THEN** the operator sees one link per person, and no raw token is written to any file, log or tracked location

#### Scenario: Lost link
- **WHEN** the operator did not save a link
- **THEN** the admin reissues that person's link from the Atur screen, since the raw token cannot be recovered

### Requirement: Production-only guard
The seed SHALL run only against an explicitly configured production database and SHALL NOT use dummy data. It SHALL refuse to run when the production configuration is missing or when people already exist.

#### Scenario: Missing configuration
- **WHEN** the seed is started without the production database settings
- **THEN** it stops with an error and changes nothing

#### Scenario: Run twice
- **WHEN** the seed is started against a database that already has people
- **THEN** it stops without adding, changing or reissuing anything

#### Scenario: Dummy data stays out
- **WHEN** the seed has run
- **THEN** no person, token or text from the dummy test data exists in the database

### Requirement: Textbook library loaded by the admin
The ABY dialogue library SHALL NOT be loaded by the seed or bundled into the deployed app. The admin SHALL load it once from a local file, and every dialogue SHALL start as not yet checked.

#### Scenario: Build output
- **WHEN** the app is built for production
- **THEN** the build output contains no textbook text

#### Scenario: Admin loads the library
- **WHEN** the admin loads the library file in the Atur screen
- **THEN** the dialogues are stored with status "belum diperiksa", and loading it again does not overwrite existing dialogues

#### Scenario: Who can read it
- **WHEN** someone who is not signed in as a class member requests the dialogues
- **THEN** the database returns none

### Requirement: Usage data starts empty
The seed SHALL NOT create submissions, corrections, model recordings, schedule entries, push subscriptions or reminder records.

#### Scenario: First day
- **WHEN** the class opens the app before the ustadz has scheduled anything
- **THEN** participants see that no practice is scheduled, and no reminders are sent
