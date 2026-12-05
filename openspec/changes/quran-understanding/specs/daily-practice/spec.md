# Spec Delta

## ADDED Requirements

### Requirement: Daily quiz of five questions
The Today screen SHALL offer one quiz per local day with five questions on checked Qur'an verses, taking about five minutes. It SHALL need no action from the ustadz on that day.

#### Scenario: Open Today
- **WHEN** a participant opens Today
- **THEN** today's five-question quiz is offered

### Requirement: Question types
Each quiz SHALL mix word-meaning questions with at least one question on the week's pattern, asked about a word in the verse that shows the pattern.

#### Scenario: Pattern question
- **WHEN** the week's pattern is "manshub" and a quiz verse contains a manshub noun
- **THEN** one question asks for the case of that word

### Requirement: Verse in context
Each question SHALL show the whole vowelled verse with its surah and verse number and highlight the word being asked.

#### Scenario: Question shown
- **WHEN** a question appears
- **THEN** the full verse and its reference are visible with the target word highlighted

### Requirement: Automatic checking
Every answer SHALL be checked by the app immediately, and the correct answer SHALL be shown after each question.

#### Scenario: Wrong answer
- **WHEN** a participant picks a wrong meaning
- **THEN** the app marks it wrong and shows the correct meaning

### Requirement: Quiz verse selection
Quiz verses SHALL come from the week's verses for the ustadz's pattern. Without a pattern this week, the previous week's pattern SHALL be used; without any pattern, checked verses in Qur'an order.

#### Scenario: Ustadz chose nothing this week
- **WHEN** the ustadz set no pattern this week but did last week
- **THEN** the quiz uses last week's pattern

#### Scenario: No checked verses
- **WHEN** no verse has been checked yet
- **THEN** Today explains that the quiz is not ready yet, and the day does not count

### Requirement: What counts as studied
A day SHALL count as studied once the participant has answered all five questions of that day's quiz, whatever the score.

#### Scenario: Low score
- **WHEN** a participant finishes the quiz with one correct answer
- **THEN** the day counts as studied

### Requirement: Retry for practice
After finishing, the participant MAY redo the day's quiz for practice. A retry SHALL NOT change whether the day counts.

#### Scenario: Retry
- **WHEN** a participant redoes today's quiz
- **THEN** the day stays counted as studied

## REMOVED Requirements

### Requirement: Three-step session
**Reason**: Daily dialogue practice is replaced by the daily quiz; the class hiwar session needs no preparation in the app.
**Migration**: None; the Today screen shows the quiz.

### Requirement: Recording limits
**Reason**: There is no daily recording any more.
**Migration**: Recording limits move to `weekly-recitation`.

### Requirement: Roles swap daily
**Reason**: Dialogue roles no longer exist.
**Migration**: None.

### Requirement: What counts as submitted
**Reason**: A day is now counted by quiz completion.
**Migration**: See "What counts as studied".

### Requirement: Correction shown next day
**Reason**: Daily work is checked automatically; ustadz corrections apply to the weekly recitation only.
**Migration**: See `weekly-recitation` "Correction".
