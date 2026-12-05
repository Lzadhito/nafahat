# Spec Delta

## ADDED Requirements

### Requirement: No ranking
The board SHALL NOT show scores, counts, streaks or any ordering by performance. Participants SHALL be listed in a fixed order by name.

#### Scenario: Board order
- **WHEN** some participants have studied today and others have not
- **THEN** the list order stays by name

### Requirement: Studied today
The board SHALL show, for each participant, only whether they have studied today in their own local day.

#### Scenario: Studied today
- **WHEN** a participant finishes today's quiz
- **THEN** their check appears on the board

#### Scenario: Recitation not shown
- **WHEN** a participant sends their weekly recitation
- **THEN** the board does not change

## REMOVED Requirements

### Requirement: Status and streak
**Reason**: Streaks are removed.
**Migration**: See "Studied today".

### Requirement: Forgiving streak
**Reason**: Streaks are removed; the app has no competitive element.
**Migration**: None.

### Requirement: Derived, not stored
**Reason**: Only described how streaks were computed.
**Migration**: None.
