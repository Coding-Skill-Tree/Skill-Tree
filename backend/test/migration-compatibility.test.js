import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isMigrationCoveredByProductionHistory } from '../src/lib/migration-compatibility.js';

const productionProgressionHistory = new Map([
  ['024_question_bank_v2_5_content_corrections_prod_rebased.sql', '1588a833e71c88156aa6f61893ca09f9489a387f62b615effb774d4940808c8f'],
  ['029_question_bank_v2_7_expansion.sql', 'fe35c7f6e196b9aa602affb00c8b207b0d515a914e7aed0cf449dbb75f2ad796'],
  ['031_question_bank_v2_7_progression_levels.sql', '2dece38883b95a9e30a56a7959c37a7926a0769d73d9d25f5318cc4df3242f1c'],
]);

test('rebased production achievement migration covers the original filename', () => {
  const history = new Map([
    ['020_level_and_achievement_milestones_prod_rebased.sql', 'ec18cbc8b5d9c7e469821d141101ad29f3749e4da00af45a3fcefe6aea308389'],
  ]);
  assert.equal(isMigrationCoveredByProductionHistory('020_level_and_achievement_milestones.sql', history), true);
  history.set('020_level_and_achievement_milestones_prod_rebased.sql', 'wrong-checksum');
  assert.equal(isMigrationCoveredByProductionHistory('020_level_and_achievement_milestones.sql', history), false);
});

test('rebased production question corrections cover the original filename', () => {
  assert.equal(isMigrationCoveredByProductionHistory(
    '024_question_bank_v2_5_content_corrections.sql',
    productionProgressionHistory,
  ), true);
});

test('the older question baseline is skipped only when all later recorded migrations match', () => {
  assert.equal(isMigrationCoveredByProductionHistory(
    '021_question_bank_v2_4_progression.sql',
    productionProgressionHistory,
  ), true);
  productionProgressionHistory.delete('031_question_bank_v2_7_progression_levels.sql');
  assert.equal(isMigrationCoveredByProductionHistory(
    '021_question_bank_v2_4_progression.sql',
    productionProgressionHistory,
  ), false);
});

test('unknown migrations do not receive compatibility skips', () => {
  assert.equal(isMigrationCoveredByProductionHistory('037_member_notifications.sql', productionProgressionHistory), false);
});
