-- Migration: add two_factor_enabled to users, add two_factor_codes and statuses tables, add description to conversations

-- 1) Add twoFactorEnabled to users
ALTER TABLE users
ADD COLUMN IF NOT EXISTS "twoFactorEnabled" boolean DEFAULT false;

-- 2) Add description to conversations
ALTER TABLE conversations
ADD COLUMN IF NOT EXISTS description varchar(200);

-- 3) Create two_factor_codes table
CREATE TABLE IF NOT EXISTS two_factor_codes (
  id SERIAL PRIMARY KEY,
  "userId" integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code varchar(32) NOT NULL,
  "expiresAt" timestamp NULL,
  used boolean DEFAULT false,
  "createdAt" timestamp DEFAULT now()
);

-- 4) Create statuses table
CREATE TABLE IF NOT EXISTS statuses (
  id SERIAL PRIMARY KEY,
  "userId" integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content text,
  "mediaUrl" varchar(400),
  "mediaType" varchar(50),
  "createdAt" timestamp DEFAULT now()
);
