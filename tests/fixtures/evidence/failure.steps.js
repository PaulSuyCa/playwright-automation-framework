const { Given, Then } = require('@cucumber/cucumber');
const assert = require('node:assert/strict');

Given('a local page is ready for evidence', async function () {
  await this.page.setContent('<html><body><h1>Evidence validation</h1></body></html>');
  assert.equal(await this.page.locator('h1').textContent(), 'Evidence validation');
});

Then('an intentional assertion failure occurs', function () {
  assert.fail('FRAMEWORK_EXPECTED_EVIDENCE_FAILURE');
});
