# money-map

## ADDED Requirements

### Requirement: Private item list

The system SHALL let a signed-in user add, edit, delete and restore money map items that only they can read.

#### Scenario: Undo a delete

- **WHEN** the user deletes an item and presses undo within 8 seconds
- **THEN** the item returns with its original content

#### Scenario: Load fails

- **WHEN** items cannot be loaded
- **THEN** an error with a retry button is shown, not an empty list

### Requirement: Findable score

The system SHALL show the share of required facts filled in: document location and family told for every item except contacts, plus beneficiary for insurance and retirement items.

#### Scenario: One gap left

- **WHEN** any required fact is missing
- **THEN** the score is below 100% and the item names the gap

### Requirement: Sensitive data is rejected

The system SHALL refuse to save text that looks like a full account number, ID number, password, PIN or seed phrase.

#### Scenario: Full account number

- **WHEN** the user saves an item with a 10-digit account number in its details
- **THEN** nothing is sent and the form explains what to write instead

### Requirement: Family letter

The system SHALL generate a letter from the items that the user can copy or download as text.

#### Scenario: Letter content

- **WHEN** the user opens the letter
- **THEN** it lists first steps and every item grouped by category, without empty fields
