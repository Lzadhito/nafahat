# admin Specification

## Purpose
The admin screen: running the class. A person may hold several roles (for example participant and admin).

## Requirements

### Requirement: Manage participants
The admin SHALL manage the participant list: name, roles, ikhwan/akhwat, time zone, reminder time and personal link.

#### Scenario: Add participant
- **WHEN** the admin adds a person
- **THEN** a personal link is generated for them

### Requirement: Weekly pairs
The admin SHALL set the weekly pairs. Automatic rotation is out of scope for now.

#### Scenario: Set pairs
- **WHEN** the admin saves a week's pairs
- **THEN** participants see their partner for that week

### Requirement: Enter dialogue text
The admin SHALL enter dialogue text (see `lesson-content`) and set the daily slice size.

#### Scenario: Change slice size
- **WHEN** the admin changes the slice size
- **THEN** later days use the new size

### Requirement: No audio access
The admin screen SHALL NOT offer playback of participant recordings.

#### Scenario: Admin screen
- **WHEN** the admin views a submission entry
- **THEN** only status is shown
