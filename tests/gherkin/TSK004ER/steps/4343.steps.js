import { Given, When, Then } from "@cucumber/cucumber";
import assert from "assert";
import { ArchitecturalDecisionRecord } from "../../../../src/plugins/classes.js";

let adr;

Given("an ADR with negative consequences containing leading and trailing whitespace", function () {
    adr = new ArchitecturalDecisionRecord({
        decisionOutcome: {
            chosenOption: "Option A",
            explanation: "Best choice.",
            positiveConsequences: [],
            negativeConsequences: ["  some downside  ", "\ttab-padded  "]
        }
    });
});

Given("an ADR with empty string links", function () {
    adr = new ArchitecturalDecisionRecord({
        links: ["", "valid link", ""]
    });
});

Given("an ADR with valid negative consequences", function () {
    adr = new ArchitecturalDecisionRecord({
        decisionOutcome: {
            chosenOption: "Option B",
            explanation: "Good.",
            positiveConsequences: [],
            negativeConsequences: ["Increased complexity", "Higher maintenance cost"]
        }
    });
});

When("the ADR is created", function () {
    // ADR is already created in the Given step; cleanUp() runs in the constructor
});

Then("the negative consequences should have whitespace removed", function () {
    const cons = adr.decisionOutcome.negativeConsequences;
    assert.strictEqual(cons[0], "some downside");
    assert.strictEqual(cons[1], "tab-padded");
});

Then("the links array should not contain empty strings", function () {
    const hasEmpty = adr.links.some((l) => l === "");
    assert.strictEqual(hasEmpty, false);
    assert.ok(adr.links.includes("valid link"));
});

Then("the negative consequences should retain their content", function () {
    const cons = adr.decisionOutcome.negativeConsequences;
    assert.strictEqual(cons[0], "Increased complexity");
    assert.strictEqual(cons[1], "Higher maintenance cost");
});
