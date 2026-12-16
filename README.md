# SOFTER living archive

A mobile app that collects feedback and photos from events at SOFTER lab, a community lab where people learn about technology in a safe, welcoming space.

The app is a **living archive**: after every workshop, participants answer a short survey and can add a photo of what they made. Over time, this gives SOFTER real feedback to improve its events and to use when applying for funding.

Built with React Native (Expo) and Supabase as the exam project for *Mobiludvikling – React Native* (autumn 2026).

## What the app does

**Participants** (no account or name needed)
- Check in to an event by scanning its QR code, or typing its 6-character code
- Answer the survey: one question per screen, with a progress bar
- Add a photo, with a consent check before it is shared
- Unlock the photo archive by answering a survey, and browse photos from all events
- See the events they have attended under *My events*

**Staff**
- Log in with email and password, or apply for staff access in the app
- Create events and show the QR code full screen during the event
- See results live as participants answer (only once at least 3 have answered, to keep answers anonymous)
- Approve or remove staff members
- Moderate the photo archive

## Tech stack

- **React Native** with **Expo SDK 58**
- **React Navigation** (native stack)
- **Supabase**: Postgres database, authentication (anonymous and email), storage for photos, and realtime updates
- **Row Level Security (RLS)** in the database controls who can read and change what. The app talks directly to Supabase without its own backend server.

## Project structure

```
softer-living-archive/
├─ app/                      The Expo app
│  ├─ App.js                 Signs the user in and starts the navigation
│  └─ src/
│     ├─ lib/supabase.js     Shared Supabase client
│     ├─ navigation/         All screens and how they connect
│     └─ screens/            One file per screen
└─ supabase/                 SQL to set up the database from scratch
   ├─ 01_tables.sql
   ├─ 02_functions.sql
   ├─ 03_rls.sql
   ├─ 04_storage.sql
   ├─ 05_seed.sql            The survey questions
   └─ 06_realtime.sql
```

## Getting started

### 1. Set up Supabase

1. Create a new project at [supabase.com](https://supabase.com) (choose an EU region).
2. In the **SQL Editor**, run the files in `supabase/` in order, from `01` to `06`.
3. Under **Authentication → Sign In / Providers**:
    - turn on **Allow anonymous sign-ins**
    - under **Email**, turn off **Confirm email**
4. Create the first staff member (see *Administration* below).

### 2. Run the app

Requirements: [Node.js](https://nodejs.org) (LTS) and the **Expo Go** app on your phone.

```
cd app
npm install
```

Create a file called `app/.env` with your project's URL and publishable key (found under **Connect** in Supabase):

```
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_KEY=sb_publishable_...
```

Then start the app and scan the QR code in the terminal with your phone:

```
npx expo start
```

The publishable key is safe to have in the app, because access to data is controlled by RLS. Never use the secret (service role) key in the app.

## Administration

**The first staff member** has to be added in Supabase, since there is no one to approve them yet:

1. **Authentication → Users → Add user** (email and password, tick *Auto confirm*).
2. Copy the user's id, and run in the SQL Editor:
   ```sql
   insert into staff (user_id, email, approved)
   values ('USER-ID', 'name@example.com', true);
   ```

**After that**, new staff apply for access in the app (*Staff → Apply for staff access*), and an existing staff member approves them under *Staff members*. Removing someone from *Staff members* takes away their access.

**Forgotten passwords** can be reset from the user's page under **Authentication → Users** in Supabase.

## Privacy

- Participants never give their name or email. They are signed in anonymously on their phone.
- Staff see results only as totals and comments, never who answered what, and only once an event has at least 3 responses.
- Photos are only shared after the participant confirms that no one can be recognised, or that everyone in the photo has agreed. Participants can delete their own photos.
- Photos are stored in a private bucket and are only visible to people who have answered a survey.

## Known limitations and next steps

- **Notifications**: remind participants to give feedback a few hours after an event, and before the survey closes.
- **QR code links**: let the phone's normal camera open the app, and send people without the app to the App Store or Google Play.
- **Offline**: save unfinished surveys on the phone, so they can be finished later.
- **Before publishing to the stores**: a way to report photos, a way for staff to delete their account, and moving the Supabase project and developer accounts to the association.
- **Design**: the interface will be redesigned. Colours and spacing should first be gathered in one shared theme file.