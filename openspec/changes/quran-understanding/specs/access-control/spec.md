# Spec Delta

## ADDED Requirements

### Requirement: Quiz results are private
A participant's quiz answers and scores SHALL be readable only by that participant.

#### Scenario: Another member asks for them
- **WHEN** another participant, the ustadz or the admin requests a participant's quiz results
- **THEN** the request is refused

## MODIFIED Requirements

### Requirement: Board shows no audio
The class board SHALL show only whether each participant has studied today, never audio, scores or streaks.

#### Scenario: Board content
- **WHEN** any participant opens the board
- **THEN** they see today's checks only
