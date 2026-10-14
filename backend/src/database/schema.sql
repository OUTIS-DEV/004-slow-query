CREATE SCHEMA IF NOT EXISTS challenge_004;

CREATE TABLE IF NOT EXISTS challenge_004.projects (
  id SMALLINT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS challenge_004.tasks (
  id BIGINT PRIMARY KEY,
  project_id SMALLINT NOT NULL REFERENCES challenge_004.projects(id),
  title TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('open', 'blocked', 'in_progress', 'done')),
  priority SMALLINT NOT NULL CHECK (priority BETWEEN 1 AND 4),
  assignee_email TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL
);
