# claude-connector

## ADDED Requirements

### Requirement: Work with transactions from Claude

The system SHALL let Claude list, summarise, add, edit and delete the transactions of the user who approved it, and no one else's.

#### Scenario: Category left out

- **WHEN** Claude adds an expense without a category
- **THEN** the user's import rules pick one and the entry is marked for review

#### Scenario: Summary

- **WHEN** Claude asks for a month's summary
- **THEN** totals and budgets match the board, with transfers in neither income nor spending

### Requirement: Work with tax, money map and settings from Claude

The system SHALL let Claude read and change the user's tax figures, money map items, settings and category rules, with the same rules as the board.

#### Scenario: Part of a tax year

- **WHEN** Claude saves one deduction for a tax year
- **THEN** the other figures of that year, and other years, stay as they were

#### Scenario: Sensitive text

- **WHEN** Claude adds a money map item holding a full account number, a password or a recovery phrase
- **THEN** it is refused

### Requirement: Limit connected apps

The system SHALL stop a connected app from using API tokens or money map sharing, also when it calls the Data API directly.

#### Scenario: Direct call

- **WHEN** a token issued to a connected app reads `api_tokens` or `money_map_viewers`
- **THEN** no rows are returned

### Requirement: Approve and disconnect

The system SHALL ask the signed-in user before connecting an app, and SHALL let them disconnect it.

#### Scenario: Unknown return address

- **WHEN** the request would return to an address that is neither Claude's nor on this computer
- **THEN** it cannot be approved

#### Scenario: Disconnected

- **WHEN** the user disconnects Claude
- **THEN** its next request is refused
