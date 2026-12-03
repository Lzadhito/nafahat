# lesson-content Specification

## Purpose
How dialogue material is stored and what may enter the repository. Stage 1 uses dialogues from the textbook *Al-'Arabiyyah Baina Yadaik* (ABY).

## Requirements

### Requirement: Generic dialogue data
A dialogue SHALL be stored as generic data (unit, lesson, line order, free-text role label, vowelled text, model audio) and SHALL NOT be tied to one book.

#### Scenario: Another book
- **WHEN** the admin enters dialogues from a different book
- **THEN** the same structure holds them

### Requirement: Role labels are free text
Roles SHALL be labelled by name per dialogue (for example a character name), not fixed as A/B.

#### Scenario: Two named roles
- **WHEN** a dialogue is shown
- **THEN** each line carries its role's label

### Requirement: Checked text
Text extracted from the book SHALL be checked by a human, since vowel marks are the most error-prone part, and used dialogues SHALL be reviewed by the ustadz.

#### Scenario: Doubtful vowel marks
- **WHEN** an extracted line has uncertain vowel marks
- **THEN** it is flagged for review

### Requirement: No copyrighted material in the repository
The repository and build output SHALL NOT contain textbook pages, textbook text or audio. The app SHALL display only the slice currently being practiced.

#### Scenario: Repository scan
- **WHEN** tracked files are searched for PDFs, audio and textbook text
- **THEN** none are found; seed data is invented

### Requirement: Adjustable slice size
The daily slice SHALL default to 3–4 question-answer pairs and be adjustable by the admin.

#### Scenario: Long dialogue
- **WHEN** a dialogue is longer than one slice
- **THEN** it is split across days

### Requirement: Model audio sources
Model audio SHALL come, in order of preference, from the ustadz's recordings, licensed publisher audio if permitted, then synthetic speech only if the ustadz judges it good enough.

#### Scenario: Synthetic audio
- **WHEN** only synthetic audio exists
- **THEN** it is used only after the ustadz approves it
