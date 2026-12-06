# Ascension Android build

This repository contains the Ascension 2.0 Android + Supabase project in
`Ascension-2.0-Android-Cloud-source.zip`.

## Build an APK
Open the Actions tab, choose **Build Ascension Android APK**, then select
**Run workflow**. Download the `Ascension-Android-debug` artifact when the
run finishes.

## Configure Supabase
Create a Supabase project, enable anonymous sign-in, and run
`supabase/schema.sql` from the archive in the Supabase SQL Editor.
Then add these repository Actions secrets:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Without those two secrets, the APK still builds, but cloud sign-in and groups
remain disabled. Never use a `service_role` or secret key in the app.

The local training history remains on the phone. The cloud stores only a
display name, global rank, weekly check-in score and private-group membership.
