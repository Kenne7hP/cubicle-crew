import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { OFFICE_CAST, castPose } from '../public/office-cast.js';

test('each cast member has both sprite sizes for every live portrait pose', () => {
  for (const { id } of OFFICE_CAST) {
    for (const pose of ['running', 'confirm', 'done', 'failed', 'idle']) {
      for (const [suffix, size] of [['', 1024], ['-64', 64]]) {
        const url = new URL('../public/assets/office-' + id + '/' + pose + suffix + '.png', import.meta.url);
        const file = readFileSync(url);
        assert.equal(file.toString('ascii', 12, 16), 'IHDR');
        assert.equal(file.readUInt32BE(16), size);
        assert.equal(file.readUInt32BE(20), size);
      }
    }
  }
});

test('cast portraits follow live activity and expire transient outcomes', () => {
  const agent = { state: 'running' };
  assert.equal(castPose(agent, 1000), 'running');
  agent.state = 'waiting';
  assert.equal(castPose(agent, 1000), 'confirm');
  agent.state = 'idle';
  agent.outcome = { kind: 'success', until: 2800 };
  assert.equal(castPose(agent, 1000), 'done');
  agent.outcome.kind = 'error';
  assert.equal(castPose(agent, 1000), 'failed');
  assert.equal(castPose(agent, 2800), 'idle');
  agent.uncertain = true;
  assert.equal(castPose(agent, 2800), null);
});
