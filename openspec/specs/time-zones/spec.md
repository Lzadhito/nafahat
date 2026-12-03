# time-zones Specification

## Purpose
Participants live in different time zones (for example UTC+7 and UTC+9). Everything date-related follows the person's own zone.

## Requirements

### Requirement: Per-person time zone
Each person SHALL have their own time zone, and reminder times SHALL be stored as that person's local time.

#### Scenario: Reminder in local time
- **WHEN** a participant in UTC+9 has a reminder at 05:00
- **THEN** it fires at 05:00 their local time

### Requirement: Local day boundary
A day SHALL change at 00:00 local time for each person, seven days a week.

#### Scenario: Slice changes earlier for one person
- **WHEN** it is 23:00 for a participant in UTC+7 and already the next day for one in UTC+9
- **THEN** the second sees the next day's slice while the first still sees today's

### Requirement: Rotation and slices tolerate the offset
Weekly pairing and daily slice assignment SHALL work correctly across zones.

#### Scenario: Week boundary
- **WHEN** a new week starts in one zone before another
- **THEN** each person's pairing and slice are resolved from their own local date
