# PULSE10 — 10-minute home workouts

A dark, premium-feel Expo React Native starter app for short evening bodyweight sessions.

## Included
- Six workout focuses: biceps, triceps, belly/core, legs, chest and full body
- Male/female coach presentation selector
- Eight-move circuits with 60-second intervals and 15-second rests (about 9 minutes 45 seconds of timed work/rest, plus transitions)
- Spoken coaching cues using Expo Speech
- On-device workout history using AsyncStorage
- Beginner-friendly, no-equipment exercise choices

## Run locally
1. Install Node.js (LTS) and Git.
2. Run `npm install`.
3. Run `npx expo start`.
4. Install Expo Go on an Android phone and scan the QR code.

## Build an Android APK
Use EAS Build after configuring an Expo account:
`npx eas-cli build:configure`
`npx eas-cli build --platform android --profile preview`

## Important scope notes
The coach illustration is a placeholder emoji, not a photorealistic animated 3D trainer. Camera-based pose tracking, body measurements, cloud accounts, notifications, and a true 7-day challenge scheduler are not implemented in this starter. Exercise durations are configurable sample intervals; this is not medical advice. Stop if an exercise causes pain, and choose an easier variation when needed.
