# Spec Delta

## ADDED Requirements

### Requirement: Tokens are stored as hashes
The system SHALL store only a hash of each personal-link token, and SHALL show the raw link once, at the moment it is issued.

#### Scenario: Database contents
- **WHEN** the people table is read directly, even with full access
- **THEN** no raw token is present, only hashes

#### Scenario: Issuing a link
- **WHEN** the admin adds a person or reissues a link
- **THEN** the raw link is shown once and cannot be displayed again afterwards
