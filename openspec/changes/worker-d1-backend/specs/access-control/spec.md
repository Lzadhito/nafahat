# Spec Delta

## MODIFIED Requirements

### Requirement: Participant recordings are private
A recording submitted by a participant, ikhwan or akhwat, SHALL be readable only by that participant and the ustadz, with no exception.

#### Scenario: Another participant asks for it
- **WHEN** any other participant, or the admin, requests a participant's recording
- **THEN** the server refuses the request

#### Scenario: Refusal does not depend on the UI
- **WHEN** a client bypasses the app and calls the server's data interface directly
- **THEN** the same refusal applies

## ADDED Requirements

### Requirement: Server is the only route to the data
The stored data, including all audio, SHALL be reachable only through the server's data interface. No browser or other client SHALL be able to connect to the database directly.

#### Scenario: Client looks for another way in
- **WHEN** a client tries to reach the database or its stored audio by any route other than the server's data interface
- **THEN** no such route exists

### Requirement: Identity comes from the token, never from the client
The server SHALL determine who is asking only from the personal-link token sent with the request. It SHALL NOT accept a person identifier, role or gender from the request as proof of identity or permission.

#### Scenario: Client claims to be the ustadz
- **WHEN** a participant's request names the ustadz's identifier, or states a role the participant does not hold
- **THEN** the server ignores the claim and treats the request as coming from the token's owner

#### Scenario: Missing or unknown token
- **WHEN** a request carries no token, an unknown token or a revoked token
- **THEN** the server returns no data and no audio

### Requirement: Refusals reveal nothing
A refusal SHALL look the same whether the requested recording does not exist or the caller may not hear it.

#### Scenario: Guessing recording identifiers
- **WHEN** a participant requests an identifier that belongs to another participant, and another that does not exist
- **THEN** both receive the same refusal
