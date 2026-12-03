# access-control Specification

## Purpose
Defines who may see or hear what. This is a hard rule: it is enforced in the database, not only hidden in the UI.

## Requirements

### Requirement: Akhwat recordings are private
A recording submitted by an akhwat participant SHALL be readable only by that participant and the ustadz, with no exception.

#### Scenario: Another participant asks for it
- **WHEN** any other participant, or the admin, requests an akhwat participant's recording
- **THEN** the database refuses the request

#### Scenario: Refusal does not depend on the UI
- **WHEN** a client bypasses the app and queries the database directly
- **THEN** the same refusal applies

### Requirement: Ikhwan recordings are shared narrowly
A recording submitted by an ikhwan participant SHALL be readable only by the owner, that week's partner and the ustadz.

#### Scenario: Non-partner asks
- **WHEN** a participant who is not the owner, partner or ustadz requests the recording
- **THEN** the request is refused

### Requirement: Joint playback and corrections follow the recording
The joint (partner) playback SHALL be visible to the owner, the partner and the ustadz. A correction SHALL be visible to the owner of the recording, and to the partner only when the owner is ikhwan.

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
