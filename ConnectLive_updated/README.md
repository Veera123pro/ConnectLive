# ConnectLive

## Run locally
Open this folder in VS Code and use Live Server on `index.html`, or run `start.bat`. Sign in with a registered account.

## Firebase setup
1. Confirm `js/firebase-config.js` contains your Firebase web app config.
2. In the project root, run `firebase use connectlive-app` (or select your own project).
3. Deploy both rules: `firebase deploy --only firestore:rules,storage`.
4. Enable Email/Password sign-in in Firebase Authentication.
5. Create Firestore Database and enable Firebase Storage.

## Features in this update
- In-app New Conversation dialog (email lookup through `userDirectory`).
- Contacts and Favorites views based on existing conversations.
- Favorite contacts stored in the signed-in user's private `users/{uid}` document.
- Profile display-name settings.
- Image/PDF/document attachment upload (5 MB maximum) and chat display.

## Notes
- A person must register/sign in at least once so their `userDirectory` record is created.
- Storage rules use Firestore participant checks for conversation attachments. Deploy Storage rules after enabling Storage.
- Test with two different accounts in separate browser profiles to verify real-time delivery.
