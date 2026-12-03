# class-board Specification

## Purpose
A light motivational board: who practiced today and consecutive-day streaks. No audio.

## Requirements

### Requirement: Status and streak
The board SHALL show each participant's submission status for today and their streak of consecutive days.

#### Scenario: Submitted today
- **WHEN** a participant submits
- **THEN** their check appears on the board

### Requirement: Forgiving streak
One missed day SHALL NOT break a streak; two consecutive missed days SHALL break it. There is no "debt" for missed days.

#### Scenario: One miss
- **WHEN** a participant misses a single day
- **THEN** the streak continues

#### Scenario: Two misses
- **WHEN** a participant misses two days in a row
- **THEN** the streak resets

### Requirement: Derived, not stored
Streaks SHALL be computed from submissions, not stored separately.

#### Scenario: Recompute
- **WHEN** submissions change
- **THEN** the streak reflects them on the next view
