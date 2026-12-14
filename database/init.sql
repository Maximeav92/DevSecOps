CREATE TABLE IF NOT EXISTS tasks (
  id SERIAL PRIMARY KEY,
  titre VARCHAR(255) NOT NULL,
  terminee BOOLEAN NOT NULL DEFAULT FALSE,
  date_creation TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO tasks (titre, terminee) VALUES
  ('Préparer la démonstration', FALSE),
  ('Créer l''image Docker', TRUE);
