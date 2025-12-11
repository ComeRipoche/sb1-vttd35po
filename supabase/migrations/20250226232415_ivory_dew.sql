/*
  # Update house names schema

  1. Changes
    - Remove the name check constraint from houses table to allow any string value
    - Update existing house names to more descriptive names

  2. Security
    - Maintains existing RLS policies
*/

DO $$ BEGIN
  -- Remove the name check constraint
  ALTER TABLE houses DROP CONSTRAINT IF EXISTS houses_name_check;

  -- Update existing houses with more descriptive names
  UPDATE houses SET name = 'Chalet des Pins' WHERE name = '1';
  UPDATE houses SET name = 'Villa du Lac' WHERE name = '2';
  UPDATE houses SET name = 'Maison des Montagnes' WHERE name = '3';
END $$;