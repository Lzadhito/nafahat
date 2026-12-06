# Spec Delta

## ADDED Requirements

### Requirement: Pattern question for mood and word kind
When the week's pattern is a verb mood or a word kind, the quiz's pattern question SHALL ask about that feature of a highlighted word. For a word kind, the wrong options SHALL be other kinds of the same group (isim or huruf), and the right answer SHALL always be among the options.

#### Scenario: Mood question
- **WHEN** the week's pattern is "fi'il mudhari' manshub" and a quiz verse contains a manshub present-tense verb
- **THEN** one question asks whether the highlighted verb is marfu', manshub or majzum, and the right answer is manshub

#### Scenario: Particle question
- **WHEN** the week's pattern is "huruf nafi" and a quiz verse contains a negation particle
- **THEN** one question asks which kind of huruf the highlighted word is, and every option is a kind of huruf
