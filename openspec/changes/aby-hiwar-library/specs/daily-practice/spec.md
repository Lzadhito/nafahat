# Spec Delta

## ADDED Requirements

### Requirement: Full hiwar view
On a stage 1 day, the participant SHALL be able to open the full hiwar that today's slice comes from, with today's lines highlighted. The view SHALL NOT be available while the participant is recording.

#### Scenario: Open full hiwar
- **WHEN** the participant opens "Lihat seluruh hiwar" on Today
- **THEN** every line of the hiwar is shown and today's lines are highlighted

#### Scenario: While recording
- **WHEN** the participant is recording their role
- **THEN** the full hiwar view cannot be opened
