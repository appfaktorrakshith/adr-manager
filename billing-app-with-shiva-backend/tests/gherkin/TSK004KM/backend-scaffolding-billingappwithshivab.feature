Feature: TSK004KM Backend: Scaffolding billing-app-with-shiva-backend modular monolith shell

  Scenario: Health endpoint returns status ok
    Given the backend service is running with mock infrastructure
    When a GET request is made to "/health"
    Then the response status should be 200
    And the response body should contain status "ok"

  Scenario: CORS allows configured origin
    Given the backend service is running with mock infrastructure
    When a GET request is made to "/health" with origin "http://localhost:6482"
    Then the response should include Access-Control-Allow-Origin header "http://localhost:6482"

  Scenario: CORS denies unknown origin
    Given the backend service is running with mock infrastructure
    When a GET request is made to "/health" with origin "http://evil.example"
    Then the response should not include Access-Control-Allow-Origin header

  Scenario: Protected route returns 401 without bearer token
    Given the backend service is running with mock infrastructure
    When a GET request is made to "/api/ping" without authorization
    Then the response status should be 401
