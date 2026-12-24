-- Migration: 03_close_public_access.sql
-- Run this only AFTER the matching site code is live. That code reads and
-- writes enquiries with the server's secret key, which these rules do not limit.

ALTER TABLE enquiries ENABLE ROW LEVEL SECURITY;

-- No policies are left on purpose: nobody can reach enquiries straight from a
-- browser, and the admin panel cannot be bypassed with the password alone.
DROP POLICY IF EXISTS "Public can read public enquiries" ON enquiries;
DROP POLICY IF EXISTS "Public read access" ON enquiries;
DROP POLICY IF EXISTS "Admin can manage all enquiries" ON enquiries;
DROP POLICY IF EXISTS "Admin can read all enquiries" ON enquiries;
DROP POLICY IF EXISTS "Admin full access" ON enquiries;
DROP POLICY IF EXISTS "Admin read access" ON enquiries;
-- These three were made in the Supabase dashboard, not by 01 or 02.
DROP POLICY IF EXISTS "Allow authenticated read" ON enquiries;
DROP POLICY IF EXISTS "Allow authenticated update" ON enquiries;
DROP POLICY IF EXISTS "Allow public inserts" ON enquiries;

-- Check: this should return no rows. A row here is a rule made elsewhere.
SELECT policyname, roles, cmd FROM pg_policies
WHERE schemaname = 'public' AND tablename = 'enquiries';
