# Spec Delta

## MODIFIED Requirements

### Requirement: Roles swap daily
A participant's role SHALL alternate each day between side A and side B so both are memorised. The role of the day is the same for every participant. A side voices every speaker assigned to it (see `lesson-content`), so a participant may play several speakers of a dialogue in one session.

#### Scenario: Next day
- **WHEN** the next day begins
- **THEN** the participant is assigned the other side

#### Scenario: Several speakers on one side
- **WHEN** today's side covers more than one speaker of the dialogue
- **THEN** all of those speakers' lines in today's slice are marked as the participant's part, and the recording step covers all of them

#### Scenario: Side without lines today
- **WHEN** none of today's lines belong to the participant's side
- **THEN** the whole slice is treated as the participant's part and the recording step covers all of it

## ADDED Requirements

### Requirement: Full hiwar view
On a stage 1 day, the participant SHALL be able to open the full hiwar that today's slice comes from, with today's lines highlighted. The view SHALL NOT be available while the participant is recording.

#### Scenario: Open full hiwar
- **WHEN** the participant opens "Lihat seluruh hiwar" on Today
- **THEN** every line of the hiwar is shown and today's lines are highlighted

#### Scenario: While recording
- **WHEN** the participant is recording their role
- **THEN** the full hiwar view cannot be opened
