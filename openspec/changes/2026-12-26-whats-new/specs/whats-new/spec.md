# whats-new

## ADDED Requirements

### Requirement: Show what changed after an update

The system SHALL show the notes of every version released since the last one seen on this browser, once, when a signed-in user opens the app.

#### Scenario: Skipped versions

- **WHEN** the user opens the app after two releases with notes
- **THEN** both releases' notes are shown, and not again after closing

#### Scenario: Existing user without a remembered version

- **WHEN** someone who has signed in on this browser before opens the app and no version is remembered
- **THEN** the latest release's notes are shown

#### Scenario: New user

- **WHEN** someone signs in on this browser for the first time
- **THEN** nothing opens by itself

### Requirement: Look back at earlier notes

The system SHALL list the notes of all versions, newest first, from the Profile page.

#### Scenario: Open from Profile

- **WHEN** the user presses "What's new" on the Profile page
- **THEN** every version with notes is listed with its number and date

### Requirement: Ask for an update only when there is one

The system SHALL show the update bar only when the live version differs from the one on screen.

#### Scenario: Opened after a deploy

- **WHEN** the user opens the app after a new version is out
- **THEN** the new version loads and no update bar appears
