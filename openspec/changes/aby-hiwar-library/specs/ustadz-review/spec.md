# Spec Delta

## ADDED Requirements

### Requirement: Hiwar preview when scheduling
When scheduling stage 1, the ustadz SHALL pick a hiwar from a list showing unit, title, book page and review status, and SHALL see a preview before saving: the full text with role labels, the daily split (which lines each date gets) and highlighted doubtful lines.

#### Scenario: Pick a hiwar
- **WHEN** the ustadz picks a hiwar in the scheduling form
- **THEN** its full text is shown with each line's role and number

#### Scenario: Daily split shown
- **WHEN** the ustadz sets the start date, start line and number of days
- **THEN** the preview marks which lines each date will get, before anything is saved

#### Scenario: Flagged line
- **WHEN** the picked hiwar has a line with a doubt note
- **THEN** that line is highlighted and its note is shown

### Requirement: Editable preview
The ustadz SHALL be able to edit the hiwar in the preview, within the limits of the line structure lock (see `lesson-content`). Edits SHALL be saved when the schedule is saved, and SHALL be discarded if he leaves without saving.

#### Scenario: Fix a line and schedule
- **WHEN** the ustadz corrects a line in the preview and saves the schedule
- **THEN** the corrected text is stored and participants see it

#### Scenario: Leave without saving
- **WHEN** the ustadz edits the preview and picks another hiwar without saving
- **THEN** the first hiwar is unchanged

#### Scenario: Scheduled hiwar
- **WHEN** the ustadz previews a hiwar that has been scheduled before
- **THEN** add, delete and reorder controls are not offered

### Requirement: Sides shown in the preview
The preview SHALL show which side (A or B) each speaker is on and let the ustadz change it.

#### Scenario: Several speakers
- **WHEN** the ustadz previews a dialogue with more than two speakers
- **THEN** each speaker's side is shown next to their lines and can be switched
