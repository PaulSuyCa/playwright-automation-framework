module.exports = {
  default: {
    paths: ['tests/fixtures/evidence/failure.feature'],
    requireModule: ['ts-node/register'],
    require: [
      'src/support/world.ts',
      'src/support/hooks.ts',
      'tests/fixtures/evidence/failure.steps.js'
    ],
    format: ['progress'],
    worldParameters: {
      screenshotRoot: process.env.EVIDENCE_VALIDATION_SCREENSHOT_ROOT
    }
  }
};
