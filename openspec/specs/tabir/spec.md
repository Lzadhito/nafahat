# tabir Specification

## Purpose
Stage 2 (ta'bir, free expression), starting after one to two months of stage 1: participants compose their own dialogue around a theme.

## Requirements

### Requirement: Theme and optional target
The ustadz SHALL set a theme per day and MAY add a grammar target (for example "use the past tense").

#### Scenario: Theme set
- **WHEN** the day begins
- **THEN** participants see the theme and target

### Requirement: Record own ta'bir
A participant SHALL record their own ta'bir as a single audio recording. There is no reply step.

#### Scenario: Ta'bir sent
- **WHEN** the participant sends the recording
- **THEN** it is visible to the owner and the ustadz only, under `access-control`

### Requirement: Short correction
The ustadz SHALL be able to give a short correction on each ta'bir submission.

#### Scenario: Correction given
- **WHEN** the ustadz submits a correction
- **THEN** the owner sees it under the visibility rules of `access-control`
