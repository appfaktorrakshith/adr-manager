Feature: 4343

  Scenario: negativeConsequences are trimmed
    Given an ADR with negative consequences containing leading and trailing whitespace
    When the ADR is created
    Then the negative consequences should have whitespace removed

  Scenario: empty links are filtered out
    Given an ADR with empty string links
    When the ADR is created
    Then the links array should not contain empty strings

  Scenario: negativeConsequences content is preserved
    Given an ADR with valid negative consequences
    When the ADR is created
    Then the negative consequences should retain their content
