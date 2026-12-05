# Spec Delta

## ADDED Requirements

### Requirement: Qur'an text with per-word morphology
The app SHALL hold the vowelled text of every Qur'an verse, split into words, with each word's morphology: part of speech, root, lemma, case, verb tense and form, number and gender where they apply.

#### Scenario: Any verse
- **WHEN** the ustadz opens any verse of the Qur'an
- **THEN** each of its words shows its morphology

### Requirement: Prefilled word meanings
Each word SHALL carry an Indonesian meaning prefilled from GTAF word-by-word data. The prefilled meaning is a default that the ustadz can edit.

#### Scenario: Ustadz edits a meaning
- **WHEN** the ustadz changes a word's meaning and saves
- **THEN** quizzes use his meaning, not the prefilled one

### Requirement: Grammar terms used in class
Morphology SHALL be shown with the Arabic grammar terms used in class (for example marfu', manshub, majrur, fi'il madhi, fi'il mudhari'), not the source's English tags.

#### Scenario: Case shown
- **WHEN** a word tagged nominative is shown
- **THEN** it is labelled marfu'

### Requirement: Source attribution
The app SHALL name the Quranic Arabic Corpus with a link to corpus.quran.com and credit GTAF for word meanings, on a screen every member can reach.

#### Scenario: About screen
- **WHEN** any member opens the app's source information
- **THEN** both sources are named and the corpus link is shown

### Requirement: Checked verses
Word meanings SHALL be checked by the ustadz before use. A verse SHALL enter quizzes and recitation tasks only after the ustadz has marked it checked.

#### Scenario: Unchecked verse
- **WHEN** a verse has not been marked checked
- **THEN** it is not used in any quiz or task

#### Scenario: Verse checked
- **WHEN** the ustadz reviews a verse's meanings and marks it checked
- **THEN** it can be used in quizzes and tasks

## MODIFIED Requirements

### Requirement: No copyrighted material in the repository
The repository and build output SHALL NOT contain textbook pages, textbook text or audio. Full Qur'an translations under publisher copyright SHALL NOT be included. Qur'an text, morphology and word meanings MAY be included under their licenses with attribution.

#### Scenario: Repository scan
- **WHEN** tracked files are searched for PDFs, audio, textbook text and full verse translations
- **THEN** none are found; seed people are invented

## REMOVED Requirements

### Requirement: Checked text
**Reason**: Extracted textbook text is no longer used; the Qur'an text comes from a verified source.
**Migration**: See "Checked verses": the ustadz checks word meanings instead.

### Requirement: Generic dialogue data
**Reason**: Dialogues are no longer part of the app.
**Migration**: None; dialogue data is deleted.

### Requirement: Role labels are free text
**Reason**: Dialogues are no longer part of the app.
**Migration**: None.

### Requirement: Adjustable slice size
**Reason**: There are no daily dialogue slices; the daily quiz has a fixed five questions.
**Migration**: None.

### Requirement: Model audio sources
**Reason**: Model audio belonged to dialogue practice.
**Migration**: None.
