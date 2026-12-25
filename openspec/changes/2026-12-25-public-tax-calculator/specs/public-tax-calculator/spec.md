# public-tax-calculator

## ADDED Requirements

### Requirement: Calculate without an account

The system SHALL let anyone estimate Thai salary tax at `/tax` without signing in, and SHALL NOT send the numbers anywhere.

#### Scenario: Visitor enters income

- **WHEN** a visitor enters annual income
- **THEN** the tax due updates at once and no request carries the number

#### Scenario: Filing season

- **WHEN** the page is opened from January to April
- **THEN** last year is selected

### Requirement: Keep the numbers after sign-up

The system SHALL show the visitor's numbers on the Tax tab, unsaved, after they sign up or sign in within the same browser tab.

#### Scenario: Year already saved

- **WHEN** the user already saved that tax year
- **THEN** the saved numbers stay and the visitor's numbers are dropped
