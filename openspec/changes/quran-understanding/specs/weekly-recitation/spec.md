# Spec Delta

## Purpose

A weekly task in which each participant records the reading of a Qur'an verse shown without vowel marks, so the ustadz can check their i'rab through their vowelling.

## ADDED Requirements

### Requirement: One recitation task per week
Each participant SHALL have one recitation task per class week. A class week starts at the nahwu class time set by the admin and ends at the next one.

#### Scenario: New week
- **WHEN** the nahwu class time of a new week passes
- **THEN** each participant sees a new recitation task for that week

### Requirement: Unvowelled text
The task SHALL show the verse text without vowel marks, with its surah and verse number. Vowelled text and word meanings SHALL NOT be shown while recording.

#### Scenario: Recording screen
- **WHEN** a participant opens the recording step
- **THEN** only the unvowelled verse and its reference are shown

### Requirement: Recitation verse
The ustadz SHALL set the week's recitation verse from checked verses. If he sets none, the first of the week's quiz verses SHALL be used.

#### Scenario: Ustadz sets no verse
- **WHEN** the week starts and no recitation verse is set
- **THEN** the task uses the first verse of the week's quiz

### Requirement: Recording limits
A recording SHALL be at most about 90 seconds. The participant MAY re-record before sending; after sending it SHALL NOT be replaceable, and only one recording per week is accepted.

#### Scenario: Re-record
- **WHEN** the participant is unhappy before sending
- **THEN** they can record again

#### Scenario: Already sent
- **WHEN** the week's recording has been sent
- **THEN** no option to replace it or send another is offered

### Requirement: Recommended completion day
The task SHALL show Saturday of the class week, in the participant's local zone, as the recommended day to finish. It is a recommendation, not a deadline.

#### Scenario: Sent after Saturday
- **WHEN** a participant sends the recording on Monday of the same class week
- **THEN** it is accepted like any other submission

#### Scenario: Week has ended
- **WHEN** the next class week has started
- **THEN** the previous week's task can no longer be sent

### Requirement: Correction
The ustadz SHALL be able to correct each recitation with a short text or voice note. The participant SHALL see the correction as soon as it is given, under `access-control`.

#### Scenario: Correction given
- **WHEN** the ustadz submits a correction
- **THEN** the participant sees it on their task, together with the vowelled verse for comparison
