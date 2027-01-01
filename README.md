# Our Little World: setup (a laptop is easiest)

1. Go to supabase.com, sign up, click New project.
2. Left menu: SQL Editor > New query. Paste all of setup.sql and click Run.
3. Authentication > Users > Add user (tick Auto Confirm). Add your email, then his.
4. Authentication > Sign In / Providers: turn OFF "Allow new users to sign up".
5. SQL Editor: run the two "insert into public.members" lines from the bottom of setup.sql, without the "--", with your two emails.
6. Project Settings > API Keys: copy the publishable (or anon) key. Copy the Project URL too. Open config.js in Notepad, paste both between the quotes, save. Never use the secret key.
7. Go to app.netlify.com/drop and drag the whole "site" folder onto the page. Sign up when asked so the link stays. You get your private link.
8. Open the link, log in, tap "My memories", choose files from the media pack (unzip it first), pick a place, and Add.

Do NOT drag the media folder to Netlify. Your photos belong only inside the private app.
