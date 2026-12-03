# pairing Specification

## Purpose
Defines who practices with whom. Partners need not be online at the same time.

## Requirements

### Requirement: Weekly rotating pairs for ikhwan
Ikhwan participants SHALL be split into pairs that rotate every week, cycling through all distinct combinations before repeating.

#### Scenario: New week
- **WHEN** a new week begins
- **THEN** each ikhwan participant has a new partner according to the rotation

### Requirement: Akhwat pairs with the ustadz
An akhwat participant SHALL be paired directly with the ustadz. For each slice the ustadz SHALL record the opposite role once.

#### Scenario: Ustadz recording reused
- **WHEN** the ustadz has recorded the opposite role for a slice
- **THEN** that recording can also serve as model audio for everyone

### Requirement: No simultaneous presence needed
A pair's joint playback SHALL become complete as soon as the second partner submits, whoever submits first.

#### Scenario: Second submission
- **WHEN** the second partner submits
- **THEN** both can play the full conversation

### Requirement: Relationships are not tracked
The app SHALL NOT record relationships between participants beyond pairing (for example family ties).

#### Scenario: Data model
- **WHEN** a person is stored
- **THEN** no field describes relatives or other relations
