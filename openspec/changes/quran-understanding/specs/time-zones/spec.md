# Spec Delta

## ADDED Requirements

### Requirement: Class time is one instant
The class time SHALL be one moment for everyone and SHALL be shown in each person's own zone.

#### Scenario: Participant in UTC+9
- **WHEN** the class is Tuesday 05:15 Asia/Jakarta
- **THEN** a participant in Asia/Seoul sees Tuesday 07:15

### Requirement: Local day change
A day SHALL change at 00:00 local time for each person, seven days a week.

#### Scenario: Quiz changes earlier for one person
- **WHEN** it is 23:00 for a participant in UTC+7 and already the next day for one in UTC+9
- **THEN** the second sees the next day's quiz while the first still sees today's

## MODIFIED Requirements

### Requirement: Slices tolerate the offset
Daily quizzes and the recommended completion day SHALL be resolved from each person's own local date.

#### Scenario: Week boundary
- **WHEN** Saturday starts in one zone before another
- **THEN** each person's recommended day is their own local Saturday

## REMOVED Requirements

### Requirement: Local day boundary
**Reason**: Its scenario described dialogue slices, which no longer exist.
**Migration**: See "Local day change", same rule for the daily quiz.
