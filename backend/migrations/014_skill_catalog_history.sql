-- Preserve the XP-relevant skill classification for every published catalog.
CREATE TABLE skill_catalog_versions (
  catalog_version INTEGER PRIMARY KEY CHECK (catalog_version > 0),
  published_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE skill_catalog_node_types (
  catalog_version INTEGER NOT NULL REFERENCES skill_catalog_versions(catalog_version) ON DELETE RESTRICT,
  skill_id VARCHAR(80) NOT NULL REFERENCES skills(id) ON DELETE RESTRICT,
  node_type VARCHAR(24) NOT NULL CHECK (node_type IN ('lesson', 'unit-challenge', 'final-challenge')),
  PRIMARY KEY (catalog_version, skill_id)
);

CREATE TABLE skill_catalog_state (
  singleton_id SMALLINT PRIMARY KEY CHECK (singleton_id = 1),
  active_catalog_version INTEGER NOT NULL REFERENCES skill_catalog_versions(catalog_version) ON DELETE RESTRICT
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM skills AS skill
    JOIN skill_categories AS category ON category.id = skill.category_id
    WHERE skill.active = true AND category.active = true
  ) THEN
    RAISE EXCEPTION 'cannot initialize skill catalog history without an active catalog';
  END IF;
END;
$$;

-- Only the active catalog can be backfilled accurately; older overwritten
-- classifications were never retained and must not be fabricated here.
INSERT INTO skill_catalog_versions(catalog_version)
SELECT COALESCE(MAX(skill.catalog_version), 1)::integer
FROM skills AS skill
JOIN skill_categories AS category ON category.id = skill.category_id
WHERE skill.active = true AND category.active = true;

INSERT INTO skill_catalog_node_types(catalog_version, skill_id, node_type)
SELECT version.catalog_version, skill.id, skill.node_type
FROM skills AS skill
JOIN skill_categories AS category ON category.id = skill.category_id
CROSS JOIN skill_catalog_versions AS version
WHERE skill.active = true AND category.active = true;

INSERT INTO skill_catalog_state(singleton_id, active_catalog_version)
SELECT 1, catalog_version FROM skill_catalog_versions;

CREATE FUNCTION reject_skill_catalog_snapshot_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'published skill catalog snapshots are immutable';
  RETURN NULL;
END;
$$;

CREATE TRIGGER skill_catalog_versions_immutable
BEFORE UPDATE OR DELETE ON skill_catalog_versions
FOR EACH ROW EXECUTE FUNCTION reject_skill_catalog_snapshot_mutation();

CREATE TRIGGER skill_catalog_node_types_immutable
BEFORE UPDATE OR DELETE ON skill_catalog_node_types
FOR EACH ROW EXECUTE FUNCTION reject_skill_catalog_snapshot_mutation();

-- Catalog migrations call this after updating categories/skills, in the same
-- transaction. The state row serializes publishers and each version stores a
-- complete snapshot, including skills unchanged since the previous release.
CREATE FUNCTION publish_skill_catalog_version(p_catalog_version integer)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  current_version integer;
  snapshot_count integer;
BEGIN
  SELECT active_catalog_version INTO current_version
  FROM skill_catalog_state
  WHERE singleton_id = 1
  FOR UPDATE;

  IF current_version IS NULL THEN
    RAISE EXCEPTION 'skill catalog state is not initialized';
  END IF;
  IF p_catalog_version IS NULL OR p_catalog_version <= current_version THEN
    RAISE EXCEPTION 'new skill catalog version must be greater than %', current_version;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM skills AS skill
    JOIN skill_categories AS category ON category.id = skill.category_id
    WHERE skill.active = true AND category.active = true
  ) THEN
    RAISE EXCEPTION 'cannot publish an empty skill catalog';
  END IF;

  UPDATE skills AS skill
  SET catalog_version = p_catalog_version
  FROM skill_categories AS category
  WHERE category.id = skill.category_id
    AND skill.active = true AND category.active = true;

  INSERT INTO skill_catalog_versions(catalog_version)
  VALUES (p_catalog_version);

  INSERT INTO skill_catalog_node_types(catalog_version, skill_id, node_type)
  SELECT p_catalog_version, skill.id, skill.node_type
  FROM skills AS skill
  JOIN skill_categories AS category ON category.id = skill.category_id
  WHERE skill.active = true AND category.active = true;
  GET DIAGNOSTICS snapshot_count = ROW_COUNT;

  IF snapshot_count = 0 THEN
    RAISE EXCEPTION 'skill catalog snapshot contains no skills';
  END IF;

  UPDATE skill_catalog_state
  SET active_catalog_version = p_catalog_version
  WHERE singleton_id = 1;
END;
$$;

REVOKE ALL ON FUNCTION publish_skill_catalog_version(integer) FROM PUBLIC;

COMMENT ON TABLE skill_catalog_node_types IS
  'Immutable node_type snapshot used to calculate XP from the catalog version recorded on the event.';
COMMENT ON FUNCTION publish_skill_catalog_version(integer) IS
  'Call once after a catalog migration updates skills; publishes a complete, immutable classification snapshot.';
