@SL-8
Feature: Cancelling an order
  As a customer, I want to follow my orders, so that I know what happens
  to them.

  Rule: A customer can cancel an order while it is Processing

    Scenario: Ana cancels the order she has just placed
      Given Ana has placed an order for a Desk Mat
      When she cancels the order
      Then the order says "Cancelled"
