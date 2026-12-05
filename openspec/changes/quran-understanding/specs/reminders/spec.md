# Spec Delta

## ADDED Requirements

### Requirement: Participant chooses reminder time
A participant SHALL be able to change their own daily reminder time. A new participant's reminder time SHALL default to 18:00 in their own zone.

#### Scenario: Default
- **WHEN** a participant is added without a chosen time
- **THEN** their reminder is at 18:00 local time

#### Scenario: Participant changes it
- **WHEN** a participant sets 20:30
- **THEN** later reminders fire at 20:30 their local time

### Requirement: Weekly recitation reminder
On the recommended completion day, a participant who has not sent the week's recitation SHALL get a notification about it at their reminder time.

#### Scenario: Recitation not sent by Saturday
- **WHEN** it is Saturday at the participant's reminder time and their recitation is not sent
- **THEN** a notification reminds them of the weekly task

#### Scenario: Recitation already sent
- **WHEN** the recitation was sent before Saturday
- **THEN** no weekly reminder is sent

## MODIFIED Requirements

### Requirement: Push at local time
Each participant SHALL receive a Web Push notification at their own reminder time in their own time zone if they have not studied that day. The app SHALL NOT depend on WhatsApp APIs, bots or unofficial libraries.

#### Scenario: Reminder time reached
- **WHEN** a participant's local reminder time arrives and today's quiz is not finished
- **THEN** a notification is sent to their device

#### Scenario: Already studied
- **WHEN** the participant finished today's quiz before their reminder time
- **THEN** no daily reminder is sent
