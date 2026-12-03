# daily-practice Specification

## Purpose
Stage 1 of the daily five-minute practice: a short slice of a prepared dialogue (hiwar) with two roles.

## Requirements

### Requirement: Five-step session
The Today screen SHALL guide the participant through: listen to the model audio (~1 min), practice with gradually fading text (~2 min), record their own role without the text (~1 min), and play the joint conversation alternating with the partner's recording (~1 min).

#### Scenario: Full session
- **WHEN** a participant completes all steps
- **THEN** the session takes about five minutes or less

### Requirement: Recording limits
A recording SHALL be at most about 90 seconds. The participant MAY re-record before sending; after sending it SHALL NOT be replaceable.

#### Scenario: Re-record
- **WHEN** the participant is unhappy before sending
- **THEN** they can record again

#### Scenario: Already sent
- **WHEN** a recording has been sent
- **THEN** no option to replace it is offered

### Requirement: Roles swap daily
A participant's role SHALL alternate each day so both roles are memorised.

#### Scenario: Next day
- **WHEN** the next day begins
- **THEN** the participant is assigned the other role

### Requirement: What counts as submitted
A day SHALL count as submitted once the participant's own role recording is sent; completeness of the joint playback is measured separately.

#### Scenario: Partner has not submitted
- **WHEN** the participant sends their role and the partner has not
- **THEN** the day counts as submitted for the participant

### Requirement: Joint playback is sequential
The joint conversation SHALL play line by line in order; the app SHALL NOT merge audio files.

#### Scenario: Playback
- **WHEN** both roles exist
- **THEN** lines play alternately from each person's recording

### Requirement: Correction shown next day
The Today screen SHALL show the ustadz's correction for the previous day's submission.

#### Scenario: Correction available
- **WHEN** the ustadz has corrected yesterday's submission
- **THEN** it appears on Today
