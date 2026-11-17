-- Rollback 0009 — lead & chăm sóc khách
DROP TRIGGER IF EXISTS trg_contact_reveals_no_delete ON contact_reveals;
DROP TRIGGER IF EXISTS trg_contact_reveals_no_update ON contact_reveals;
DROP TABLE IF EXISTS contact_reveals;

DROP TRIGGER IF EXISTS trg_lead_activities_no_delete ON lead_activities;
DROP TRIGGER IF EXISTS trg_lead_activities_no_update ON lead_activities;
DROP TABLE IF EXISTS lead_activities;

DROP TABLE IF EXISTS leads;
