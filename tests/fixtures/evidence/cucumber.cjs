const path = require('node:path');
const root = path.resolve(__dirname, '../../..');
const portable = value => value.split(path.sep).join('/');

module.exports = {
  default: {
    paths: [portable(path.join(__dirname, 'failure.feature'))],
    requireModule: [require.resolve('ts-node/register')],
    require: [
      portable(path.join(root, 'src/support/world.ts')),
      portable(path.join(root, 'src/support/hooks.ts')),
      portable(path.join(__dirname, 'failure.steps.js'))
    ],
    format: ['progress']
  }
};
