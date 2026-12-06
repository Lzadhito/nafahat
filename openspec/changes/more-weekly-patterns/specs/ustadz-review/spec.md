# Spec Delta

## ADDED Requirements

### Requirement: Mood and word-kind patterns
The weekly pattern list SHALL also include the verb moods (marfu', manshub, majzum) and the word kinds the morphology data can identify (for example huruf jar, huruf nafi, dhamir, isim maushul). The list SHALL be grouped, and each pattern SHALL have at least one matching word in the Qur'an.

#### Scenario: Pick a mood
- **WHEN** the ustadz picks "fi'il mudhari' majzum" as the week's pattern
- **THEN** verse search lists verses with a majzum present-tense verb, with that word highlighted

#### Scenario: Pick a particle kind
- **WHEN** the ustadz picks "huruf jar"
- **THEN** verse search lists verses containing a preposition, with that word highlighted

#### Scenario: Existing pick still valid
- **WHEN** a week's pattern was saved before this change (for example "isim manshub")
- **THEN** it is still shown and used unchanged
