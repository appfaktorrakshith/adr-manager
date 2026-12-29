Feature: Frontend app shell scaffold

  Scenario: Build produces dist/index.html with correct asset references
    Given the billing-app-with-shiva-ui project has dependencies installed
    When the build script runs
    Then dist/index.html is produced
    And all script references in dist/index.html resolve to existing files in dist
    And dist/index.html contains no /vite.svg or /favicon.ico references
    And the dist directory contains no localhost:7133 references

  Scenario: API client attaches Authorization Bearer header
    Given a mock HTTP server listening on a free port
    And the api client is configured with token "test-token"
    When the api client makes a GET request to the mock server root path
    Then the mock server received an Authorization header "Bearer test-token"

  Scenario: API client calls onUnauthorized callback on 401 response
    Given a mock HTTP server that always returns 401
    And the api client is configured with an onUnauthorized callback
    When the api client makes a GET request to the mock server root path
    Then the onUnauthorized callback was called exactly once

  Scenario: Runtime entrypoint writes config.json from VITE_API_BASE_URL
    Given VITE_API_BASE_URL is set to "https://api.example.test"
    When the docker/40-runtime-config.sh script runs in a temp directory
    Then the generated config.json contains apiBaseUrl "https://api.example.test"
