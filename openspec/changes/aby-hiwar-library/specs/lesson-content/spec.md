# Spec Delta

## MODIFIED Requirements

### Requirement: Generic dialogue data
A dialogue SHALL be stored as generic data (unit, lesson, title, source page, line order, free-text role label, vowelled text, an optional doubt note per line, review status, model audio) and SHALL NOT be tied to one book.

#### Scenario: Another book
- **WHEN** the admin enters dialogues from a different book
- **THEN** the same structure holds them

#### Scenario: Source page kept
- **WHEN** a dialogue comes from the ABY extraction
- **THEN** it records the unit, the dialogue's place in the unit and the book page it came from

### Requirement: Checked text
Text extracted from the book SHALL be checked by the ustadz in the hiwar preview before the hiwar is first scheduled. Lines the extraction doubts SHALL carry a doubt note and SHALL be highlighted in the preview. A hiwar SHALL be marked "diperiksa" once the ustadz schedules it from the preview.

#### Scenario: Doubtful vowel marks
- **WHEN** an extracted line has uncertain vowel marks
- **THEN** it carries a doubt note and is highlighted in the ustadz's preview

#### Scenario: New hiwar
- **WHEN** a hiwar is loaded from the extraction
- **THEN** it is marked "belum diperiksa"

#### Scenario: First scheduling
- **WHEN** the ustadz saves a schedule for a hiwar marked "belum diperiksa"
- **THEN** his edits are saved and the hiwar is marked "diperiksa"

### Requirement: No copyrighted material in the repository
The repository and build output SHALL NOT contain textbook pages, textbook text or audio. The app SHALL show textbook material only as dialogue text to class members, never as page images.

#### Scenario: Repository scan
- **WHEN** tracked files are searched for PDFs, audio and textbook text
- **THEN** none are found; seed data is invented

#### Scenario: Build output scan
- **WHEN** `dist/` is searched for textbook text after a build
- **THEN** none is found

#### Scenario: No page images
- **WHEN** a class member views a hiwar
- **THEN** only its text is shown, never an image of the book page

## ADDED Requirements

### Requirement: Library loaded from an extraction file
The admin SHALL be able to load a hiwar library from an extraction file kept outside the repository. Loading SHALL add hiwars that are not yet in the app and SHALL NOT overwrite hiwars that are already present.

#### Scenario: First load
- **WHEN** the admin loads the ABY 2A extraction file
- **THEN** every dialogue in it appears in the ustadz's hiwar picker, marked "belum diperiksa"

#### Scenario: Load again
- **WHEN** the admin loads the same file after the ustadz has edited a hiwar
- **THEN** the ustadz's edited version is kept

#### Scenario: Invalid file
- **WHEN** the admin loads a file that is not a valid extraction file
- **THEN** nothing is added and an error message in Indonesian is shown

### Requirement: Line structure locks after first scheduling
Before a hiwar is first scheduled, its lines SHALL be editable in full: text, role, adding, deleting and reordering. After it has been scheduled, only text and role edits SHALL be allowed, so stored daily slices and model audio keep pointing at the same lines.

#### Scenario: Edit before scheduling
- **WHEN** the ustadz adds or deletes a line of a hiwar that has never been scheduled
- **THEN** the change is saved and lines are renumbered

#### Scenario: Structural edit after scheduling
- **WHEN** someone tries to add, delete or reorder lines of a hiwar that has been scheduled
- **THEN** the change is refused and the line count stays the same

#### Scenario: Text fix after scheduling
- **WHEN** the ustadz fixes the vowel marks of a line in a scheduled hiwar
- **THEN** the fix is saved and shown on every day that uses that line

### Requirement: Two sides per dialogue
Every dialogue SHALL be practised as two sides, A and B, even when it has more than two speakers: each speaker is assigned to one side, so one participant voices every speaker of their side. By default speakers alternate between A and B in order of first appearance. Both sides SHALL have at least one speaker when the dialogue has two or more speakers.

#### Scenario: Default sides
- **WHEN** a dialogue with four speakers is loaded
- **THEN** its first and third speakers are on side A and its second and fourth on side B

#### Scenario: Change sides
- **WHEN** the ustadz moves a speaker to the other side
- **THEN** the change is saved, including for a dialogue that has already been scheduled

#### Scenario: Empty side
- **WHEN** a change would leave side A or side B without any speaker in a dialogue with two or more speakers
- **THEN** the change is refused
