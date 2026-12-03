# ustadz-review Specification

## Purpose
The ustadz screen: reviewing submissions, giving corrections and scheduling slices or themes for the class.

## Requirements

### Requirement: Daily queue
The ustadz SHALL see a queue of today's submissions with an audio player for each.

#### Scenario: Open queue
- **WHEN** the ustadz opens the screen
- **THEN** all of today's submissions are listed and playable

### Requirement: Short corrections
The ustadz SHALL give a short correction as text or voice on any submission (memorisation, vowel marks, pronunciation).

#### Scenario: Voice correction
- **WHEN** the ustadz records a correction
- **THEN** it is attached to that submission

### Requirement: Model audio
The ustadz SHALL be able to record model audio for a slice.

#### Scenario: Record model audio
- **WHEN** the ustadz records model audio for a slice
- **THEN** participants can listen to it as the model for that slice

### Requirement: Scheduling
The ustadz SHALL be able to schedule slices (stage 1) or themes with targets (stage 2), including a whole week at once.

#### Scenario: Schedule a week
- **WHEN** the ustadz assigns seven days
- **THEN** each day shows its slice or theme

### Requirement: Ustadz does not submit
The ustadz SHALL NOT submit practice recordings.

#### Scenario: Board
- **WHEN** the board is computed
- **THEN** the ustadz is not counted as a participant
