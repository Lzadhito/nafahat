# personal-links Specification

## Purpose
Defines login-free access: each person gets a personal link carrying a secret token.

## Requirements

### Requirement: Link signs the person in
Opening a personal link SHALL open the app as that person on their daily screen, with no login form.

#### Scenario: Known token
- **WHEN** a participant opens their link
- **THEN** the app opens as that person

#### Scenario: Unknown token
- **WHEN** the token is unknown or revoked
- **THEN** the app shows an "unknown link" message and no data

### Requirement: Session is remembered
The app SHALL keep the session in the browser so later visits need no link.

#### Scenario: Return visit
- **WHEN** the person reopens the app from the home screen icon or browser
- **THEN** they are still signed in

### Requirement: Admin can revoke and reissue
The admin SHALL be able to revoke a person's link and generate a new one, for example if it leaked.

#### Scenario: Revoked link
- **WHEN** the admin revokes a link
- **THEN** the old token stops working and a new link can be shared
