# money-map-sharing

## ADDED Requirements

### Requirement: Invite by single-use link

The system SHALL let the owner create a link that gives one signed-in person read access, valid for 7 days until accepted.

#### Scenario: Link already used

- **WHEN** a second person opens a link someone else accepted
- **THEN** they see nothing of the map and are told to ask for a new link

### Requirement: Read-only viewing

The system SHALL show viewers the owner's current letter and SHALL NOT let them change items or see transactions.

#### Scenario: Owner edits an item

- **WHEN** the owner changes an item and the viewer opens the map again
- **THEN** the viewer sees the change

### Requirement: Ending access

The system SHALL let the owner remove any viewer or unused link, and let a viewer stop viewing.

#### Scenario: Access removed

- **WHEN** the owner removes a viewer
- **THEN** the viewer's next request for the map returns no items
