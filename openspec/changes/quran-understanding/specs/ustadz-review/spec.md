# Spec Delta

## ADDED Requirements

### Requirement: Weekly pattern
The ustadz SHALL be able to pick the week's pattern from a fixed list of patterns the morphology data can identify, for example a case, a verb tense, a verb form or a number.

#### Scenario: Pattern picked
- **WHEN** the ustadz picks "fi'il mudhari'" after the Tuesday class
- **THEN** that week's quizzes ask about fi'il mudhari'

### Requirement: Verse search by pattern
For a chosen pattern the app SHALL list verses containing it, and the ustadz SHALL be able to pick verses from that list for the week.

#### Scenario: Search
- **WHEN** the ustadz chooses a pattern
- **THEN** verses containing a word with that pattern are listed, with the matching word highlighted

### Requirement: Verse checking
The ustadz SHALL be able to open a verse, edit each word's meaning and mark the verse checked.

#### Scenario: Check a verse
- **WHEN** the ustadz corrects one meaning and marks the verse checked
- **THEN** the verse is saved with his meaning and becomes usable

### Requirement: Weekly correction queue
The ustadz SHALL see a queue of the current week's recitations, each with an audio player, the unvowelled and vowelled verse, and whether it is corrected.

#### Scenario: Open queue
- **WHEN** the ustadz opens the screen
- **THEN** this week's recitations are listed and playable

## MODIFIED Requirements

### Requirement: Short corrections
The ustadz SHALL give a short correction as text or voice on any recitation (vowel marks, i'rab, pronunciation).

#### Scenario: Voice correction
- **WHEN** the ustadz records a correction
- **THEN** it is attached to that recitation

### Requirement: Ustadz does not submit
The ustadz SHALL NOT take quizzes or submit recitations.

#### Scenario: Board
- **WHEN** the board is computed
- **THEN** the ustadz is not counted as a participant

## REMOVED Requirements

### Requirement: Daily queue
**Reason**: Recordings are weekly now.
**Migration**: See "Weekly correction queue".

### Requirement: Model audio
**Reason**: Model audio belonged to dialogue practice.
**Migration**: None.

### Requirement: Scheduling
**Reason**: Slices and ta'bir themes no longer exist.
**Migration**: The ustadz picks a weekly pattern and verses instead.
