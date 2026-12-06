# Spec Delta

## MODIFIED Requirements

### Requirement: Client-rendered static delivery
The app's pages SHALL be delivered as static files and render only in the browser; no page SHALL be rendered by a server. Data and scheduled jobs SHALL be served by a server on the same address as the pages.

#### Scenario: Production build
- **WHEN** the production build runs
- **THEN** the pages are static files that need no server to render, and the data server is deployed together with them under the same address

#### Scenario: Unknown path
- **WHEN** a phone opens a path that has no file and is not part of the data interface
- **THEN** the app's entry page is served and the app starts

#### Scenario: Data interface path
- **WHEN** a request is made to a path of the data interface
- **THEN** the data server answers it and the entry page is never returned in its place
