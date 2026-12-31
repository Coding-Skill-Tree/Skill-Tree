const PRODUCTION_MIGRATION_ALIASES = new Map([
  [
    '020_level_and_achievement_milestones.sql',
    {
      name: '020_level_and_achievement_milestones_prod_rebased.sql',
      checksum: 'ec18cbc8b5d9c7e469821d141101ad29f3749e4da00af45a3fcefe6aea308389',
    },
  ],
  [
    '024_question_bank_v2_5_content_corrections.sql',
    {
      name: '024_question_bank_v2_5_content_corrections_prod_rebased.sql',
      checksum: '1588a833e71c88156aa6f61893ca09f9489a387f62b615effb774d4940808c8f',
    },
  ],
]);

const PROGRESSION_BASELINE_FILE = '021_question_bank_v2_4_progression.sql';
const PRODUCTION_PROGRESSION_HISTORY = [
  {
    name: '024_question_bank_v2_5_content_corrections_prod_rebased.sql',
    checksum: '1588a833e71c88156aa6f61893ca09f9489a387f62b615effb774d4940808c8f',
  },
  {
    name: '029_question_bank_v2_7_expansion.sql',
    checksum: 'fe35c7f6e196b9aa602affb00c8b207b0d515a914e7aed0cf449dbb75f2ad796',
  },
  {
    name: '031_question_bank_v2_7_progression_levels.sql',
    checksum: '2dece38883b95a9e30a56a7959c37a7926a0769d73d9d25f5318cc4df3242f1c',
  },
];

export function isMigrationCoveredByProductionHistory(file, appliedMigrations) {
  const alias = PRODUCTION_MIGRATION_ALIASES.get(file);
  if (alias && appliedMigrations.get(alias.name) === alias.checksum) return true;

  if (file !== PROGRESSION_BASELINE_FILE) return false;
  return PRODUCTION_PROGRESSION_HISTORY.every(
    ({ name, checksum }) => appliedMigrations.get(name) === checksum,
  );
}
