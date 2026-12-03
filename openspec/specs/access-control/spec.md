# access-control Specification

## Purpose
Defines who may see or hear what. This is a hard rule: it is enforced in the database, not only hidden in the UI.

## Requirements

### Requirement: Participant recordings are private
A recording submitted by a participant, ikhwan or akhwat, SHALL be readable only by that participant and the ustadz, with no exception.

#### Scenario: Another participant asks for it
- **WHEN** any other participant, or the admin, requests a participant's recording
- **THEN** the database refuses the request

#### Scenario: Refusal does not depend on the UI
- **WHEN** a client bypasses the app and queries the database directly
- **THEN** the same refusal applies

### Requirement: Corrections follow the recording
A correction on a recording SHALL be visible only to the owner of that recording and the ustadz.

#### Scenario: Correction on an akhwat recording
- **WHEN** the ustadz corrects an akhwat participant's recording
- **THEN** only that participant can see the correction

### Requirement: Admin cannot listen
The app SHALL NOT give the admin any way to play participants' audio.

#### Scenario: Admin screen
- **WHEN** the admin opens any screen
- **THEN** no audio player for participant recordings is offered

### Requirement: Board shows no audio
The class board SHALL show only submission status and streaks, never audio.

#### Scenario: Board content
- **WHEN** any participant opens the board
- **THEN** they see checks and streak counts only

### Requirement: Relationships are not tracked
The app SHALL NOT record relationships between participants (for example family ties).

#### Scenario: Data model
- **WHEN** a person is stored
- **THEN** no field describes relatives or other relations
