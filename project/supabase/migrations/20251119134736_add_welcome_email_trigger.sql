/*
  # Add Welcome Email Trigger

  1. Changes
    - Creates a trigger function to send welcome emails when new users sign up
    - Calls the send-welcome-email edge function automatically
    - Handles errors gracefully without blocking user registration

  2. Security
    - Uses service role to call edge function
    - No sensitive data exposed
*/

-- Create function to send welcome email
CREATE OR REPLACE FUNCTION send_welcome_email_trigger()
RETURNS TRIGGER AS $$
DECLARE
  function_url TEXT;
  api_key TEXT;
  payload JSONB;
BEGIN
  -- Get the Supabase URL and service role key from environment
  function_url := current_setting('app.settings.supabase_url', true) || '/functions/v1/send-welcome-email';
  api_key := current_setting('app.settings.supabase_service_role_key', true);

  -- Build the payload
  payload := jsonb_build_object(
    'email', NEW.email,
    'name', COALESCE(NEW.full_name, split_part(NEW.email, '@', 1))
  );

  -- Call the edge function asynchronously (don't wait for response)
  -- This prevents blocking the user registration if email fails
  PERFORM net.http_post(
    url := function_url,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || api_key
    ),
    body := payload
  );

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Log error but don't fail the insert
  RAISE WARNING 'Failed to send welcome email: %', SQLERRM;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger on profiles table
DROP TRIGGER IF EXISTS on_profile_created_send_welcome_email ON profiles;

CREATE TRIGGER on_profile_created_send_welcome_email
  AFTER INSERT ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION send_welcome_email_trigger();
