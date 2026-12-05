# Spec Delta

## ADDED Requirements

### Requirement: Class schedule
The admin SHALL set the nahwu class day and time with its time zone. The default SHALL be Tuesday 05:15 Asia/Jakarta. Class weeks for the recitation task follow this setting.

#### Scenario: Default schedule
- **WHEN** no schedule has been set
- **THEN** the class week starts on Tuesday at 05:15 Asia/Jakarta

## REMOVED Requirements

### Requirement: Enter dialogue text
**Reason**: Dialogues and daily slices are no longer part of the app.
**Migration**: Qur'an data is loaded once at setup; the ustadz checks verses instead.
