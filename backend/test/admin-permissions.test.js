import test from 'node:test';
import assert from 'node:assert/strict';
import { requireMemberManager, requireOwner, requireQuestionWriter } from '../src/middleware/require-admin.js';

function runMiddleware(middleware, role) {
  let error = null;
  let continued = false;
  middleware({ admin: { role } }, {}, (nextError) => {
    error = nextError || null;
    continued = !nextError;
  });
  return { error, continued };
}

test('admin can manage members and questions while writer can only edit questions', () => {
  assert.equal(runMiddleware(requireOwner, 'owner').continued, true);
  assert.equal(runMiddleware(requireOwner, 'admin').error.status, 403);

  assert.equal(runMiddleware(requireMemberManager, 'owner').continued, true);
  assert.equal(runMiddleware(requireMemberManager, 'admin').continued, true);
  assert.equal(runMiddleware(requireMemberManager, 'writer').error.status, 403);

  assert.equal(runMiddleware(requireQuestionWriter, 'owner').continued, true);
  assert.equal(runMiddleware(requireQuestionWriter, 'admin').continued, true);
  assert.equal(runMiddleware(requireQuestionWriter, 'writer').continued, true);
});
