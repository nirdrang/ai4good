select vault.create_secret('http://kong:8000/functions/v1/coordinator-turn', 'coordinator_turn_url');
select vault.create_secret('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU', 'coordinator_service_key');
select vault.create_secret('http://kong:8000/functions/v1/notification-pass', 'notification_pass_url');
select vault.create_secret('http://kong:8000/functions/v1/screen-draft', 'screen_draft_url');
