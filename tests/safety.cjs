const assert = require("node:assert/strict");
const { msg } = require("../src/safety.cjs");
assert.equal(
  msg("Go to https://user:example@example.invalid/page?key=demo#part").text,
  "Go to https://example.invalid/page"
);
assert.equal(msg("See /search?q=sample and /next#part").text, "See /search and /next");
assert.equal(msg("3/3 verified").text, "3/3 verified");
console.log("URL redaction PASS");
