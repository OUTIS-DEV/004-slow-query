INSERT INTO challenge_004.projects (id, name) VALUES
  (1, 'Billing'),
  (2, 'Accounts'),
  (3, 'Platform'),
  (4, 'Integrations'),
  (5, 'Developer Experience'),
  (6, 'Data Operations'),
  (7, 'Release Engineering'),
  (8, 'Customer Support')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;

TRUNCATE TABLE challenge_004.tasks;

INSERT INTO challenge_004.tasks (id, project_id, title, status, priority, assignee_email, created_at)
SELECT
  series.task_id,
  ((series.task_id - 1) % 8 + 1)::smallint,
  format('%s · work item %s', project.name, series.task_id),
  CASE
    WHEN series.task_id % 20 = 0 THEN 'blocked'
    WHEN series.task_id % 4 = 0 THEN 'done'
    WHEN series.task_id % 7 = 0 THEN 'in_progress'
    ELSE 'open'
  END,
  (series.task_id % 4 + 1)::smallint,
  format('engineer%s@devboard.test', series.task_id % 24 + 1),
  DATE '2026-10-09'
    - (series.task_id % 180)::integer
    + (series.task_id % 86400)::integer * INTERVAL '1 second'
FROM generate_series(1, 150000) AS series(task_id)
JOIN challenge_004.projects AS project
  ON project.id = ((series.task_id - 1) % 8 + 1)::smallint;
