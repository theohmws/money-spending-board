# claude-connector

## ADDED Requirements

### Requirement: Work with transactions from Claude

The system SHALL let Claude list, summarise, add and edit the transactions of the user who approved it, and no one else's.

#### Scenario: Category left out

- **WHEN** Claude adds an expense without a category
- **THEN** the user's import rules pick one and the entry is marked for review

#### Scenario: Summary

- **WHEN** Claude asks for a month's summary
- **THEN** totals and budgets match the board, with transfers in neither income nor spending

### Requirement: Limit connected apps

The system SHALL stop a connected app from deleting transactions, changing settings, or reading tax figures, API tokens and the money map, also when it calls the Data API directly.

#### Scenario: Direct call

- **WHEN** a token issued to a connected app reads `money_map_items`
- **THEN** no rows are returned

### Requirement: Approve and disconnect

The system SHALL ask the signed-in user before connecting an app, and SHALL let them disconnect it.

#### Scenario: Unknown return address

- **WHEN** the request would return to an address that is neither Claude's nor on this computer
- **THEN** it cannot be approved

#### Scenario: Disconnected

- **WHEN** the user disconnects Claude
- **THEN** its next request is refused
