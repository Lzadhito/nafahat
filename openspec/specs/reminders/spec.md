# reminders Specification

## Purpose
Daily reminders sent as Web Push notifications from the installed web app.

## Requirements

### Requirement: Push at local time
Each participant SHALL receive a Web Push notification at their own reminder time in their own time zone. The app SHALL NOT depend on WhatsApp APIs, bots or unofficial libraries.

#### Scenario: Reminder time reached
- **WHEN** a participant's local reminder time arrives
- **THEN** a notification is sent to their device

### Requirement: Tap opens the app
Tapping a notification SHALL open the app.

#### Scenario: Tap
- **WHEN** the participant taps the notification
- **THEN** the app opens on the Today screen

### Requirement: Platform limit is documented
On iPhone, push works only for an app added to the Home Screen, which stores data separately from Safari. The project SHALL document how a personal link reaches the installed app.

#### Scenario: Open question
- **WHEN** the installed app has no session
- **THEN** the person can sign in again with their personal link
