/*
  # Fix Profile Insert Policy

  1. Changes
    - Add INSERT policy for profiles table to allow user profile creation during registration
    
  2. Security
    - Policy ensures users can only insert their own profile (auth.uid() = id)
    - This fixes the registration flow where new users couldn't create profiles
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'profiles' 
    AND policyname = 'Enable insert for authenticated users'
  ) THEN
    CREATE POLICY "Enable insert for authenticated users"
      ON profiles FOR INSERT
      TO authenticated
      WITH CHECK (auth.uid() = id);
  END IF;
END $$;
