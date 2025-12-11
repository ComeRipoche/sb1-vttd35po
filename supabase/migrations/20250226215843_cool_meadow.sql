/*
  # Initial Schema for Stage Management System

  1. New Tables
    - `stages`: Stores event information
      - `id` (uuid, primary key)
      - `title` (text): Event title
      - `description` (text): Event description
      - `start_date` (timestamptz): Event start date
      - `end_date` (timestamptz): Event end date
      - `category` (text): Event category (Jeûne, Froid, Nature, Ressourcement)
      - `created_at` (timestamptz): Record creation timestamp
      - `updated_at` (timestamptz): Record update timestamp

    - `houses`: Stores accommodation options
      - `id` (uuid, primary key)
      - `name` (text): House name (1, 2, or 3)
      - `capacity` (int): Maximum capacity
      - `created_at` (timestamptz): Record creation timestamp

    - `bookings`: Links participants to stages and houses
      - `id` (uuid, primary key)
      - `stage_id` (uuid, foreign key)
      - `house_id` (uuid, foreign key)
      - `participant_name` (text): Participant's name
      - `participant_email` (text): Participant's email
      - `created_at` (timestamptz): Record creation timestamp

  2. Security
    - Enable RLS on all tables
    - Public can read stages
    - Only authenticated users can manage stages, houses, and bookings
*/

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create stages table
CREATE TABLE stages (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  title text NOT NULL,
  description text,
  start_date timestamptz NOT NULL,
  end_date timestamptz NOT NULL,
  category text NOT NULL CHECK (category IN ('Jeûne', 'Froid', 'Nature', 'Ressourcement')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create houses table
CREATE TABLE houses (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text NOT NULL CHECK (name IN ('1', '2', '3')),
  capacity int NOT NULL CHECK (capacity > 0),
  created_at timestamptz DEFAULT now()
);

-- Create bookings table
CREATE TABLE bookings (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  stage_id uuid NOT NULL REFERENCES stages(id) ON DELETE CASCADE,
  house_id uuid NOT NULL REFERENCES houses(id) ON DELETE CASCADE,
  participant_name text NOT NULL,
  participant_email text NOT NULL CHECK (participant_email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
  created_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE houses ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;

-- Create policies for stages
CREATE POLICY "Allow public read access to stages" ON stages
  FOR SELECT TO public USING (true);

CREATE POLICY "Allow authenticated users full access to stages" ON stages
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Create policies for houses
CREATE POLICY "Allow public read access to houses" ON houses
  FOR SELECT TO public USING (true);

CREATE POLICY "Allow authenticated users full access to houses" ON houses
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Create policies for bookings
CREATE POLICY "Allow authenticated users full access to bookings" ON bookings
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Insert initial houses
INSERT INTO houses (name, capacity) VALUES
  ('1', 4),
  ('2', 6),
  ('3', 8);