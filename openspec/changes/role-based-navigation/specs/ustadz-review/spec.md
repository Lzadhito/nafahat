# Spec Delta

## MODIFIED Requirements

### Requirement: Daily queue
The ustadz SHALL see a queue of today's submissions with an audio player for each. The page SHALL show the progress as "N dari M sudah dikoreksi" with a progress bar, list submissions waiting for a correction before corrected ones, and collapse each corrected submission to one row whose audio and note open on demand.

#### Scenario: Open queue
- **WHEN** the ustadz opens the screen
- **THEN** all of today's submissions are listed and playable

#### Scenario: Many submissions
- **WHEN** 7 submissions arrive in one day and none is corrected
- **THEN** the page shows "0 dari 7 sudah dikoreksi", all 7 under "Menunggu catatan", and no note box until "Tulis catatan" is pressed for one of them

#### Scenario: Correct one submission
- **WHEN** the ustadz sends a note for one submission
- **THEN** it moves to "Sudah dikoreksi" as a single row, the progress becomes "1 dari 7", and pressing its row shows its audio and the note

#### Scenario: Empty note
- **WHEN** the note box is empty
- **THEN** "Kirim catatan" is disabled

#### Scenario: Everything corrected
- **WHEN** every submission of today has a note
- **THEN** the page says "Semua N setoran sudah dikoreksi" and no waiting section is shown

## ADDED Requirements

### Requirement: Weekly preparation on its own page
The weekly-preparation form (pattern, verses, recording verse) SHALL be a page separate from the review queue, opened from a "+ Materi minggu ini" button on the Koreksi page. The `Koreksi` menu item SHALL stay active on that page, and the page SHALL offer a way back to Koreksi.

#### Scenario: Review page has no form
- **WHEN** the ustadz opens Koreksi
- **THEN** only the review queue and the "+ Materi minggu ini" button are shown, not the preparation steps

#### Scenario: Open the form
- **WHEN** the ustadz presses "+ Materi minggu ini"
- **THEN** the preparation page opens with the `Koreksi` menu item still active and a "Kembali ke Koreksi" button

#### Scenario: Participant cannot open it
- **WHEN** a participant asks for the preparation page by address
- **THEN** the app shows the first page of their menu
