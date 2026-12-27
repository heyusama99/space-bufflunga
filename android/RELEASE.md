# Releasing Space Bufflunga on Google Play

This is for whoever uploads the app. It needs a Mac or PC with Java (any JDK 17 or newer, or the one inside Android Studio).

## 0. Put in the real ad IDs

The game shows Google AdMob ads. Until real IDs are in, the ads are Google's test ads and earn nothing.

1. Open admob.google.com, sign in, and add an app (Android, "not yet on a store"). Copy the **App ID** (it has a `~`).
2. In that app make two ad units: one **Interstitial** and one **Rewarded**. Copy both **ad unit IDs** (they have a `/`).
3. Under Privacy & messaging, create the European regulations (GDPR) message, or players there will see no ads.
4. Put the three IDs in `ads.properties` and run `./build.sh`, or send them to whoever builds the app. They are not secret.

The test APK always shows test ads, on purpose: never tap real ads in your own app, Google can close the AdMob account for it.

## 1. Get the files

- `SpaceBufflunga.aab`: the app bundle, built by `./build.sh` in this folder (it also makes `SpaceBufflunga.apk`, a test build you can install straight onto a phone)
- `store/`: icon, feature graphic, screenshots and `LISTING.md` with all the store text
- `PRIVACY.md`: the privacy policy (Play needs a public link to it)

## 2. Make an upload key (once, ever)

Run this and choose a strong password when it asks. Keep `upload-key.jks` and the password safe and backed up: every future update must be signed with the same key.

```
keytool -genkeypair -v -keystore upload-key.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
```

Never put this file in Git or share it.

## 3. Sign the bundle

```
./sign-release.sh /path/to/upload-key.jks upload
```

It asks for the key password and makes `SpaceBufflunga-signed.aab`. That is the file to upload.

## 4. Upload

1. In the Play Console, create the app: name Space Bufflunga: Car Jump, Game, Free.
2. Accept **Play App Signing** when asked (Google keeps the app signing key, your upload key just proves the upload is yours).
3. Create a release (start with **Internal testing** to try it on a few phones), and upload `SpaceBufflunga-signed.aab`.
4. Fill in the store listing, graphics and App content from `store/LISTING.md`.
5. New personal developer accounts must run a closed test with testers for 14 days before production. Organisation accounts can go straight to production.

## Updates later

Before building an update, raise `versionCode` by one in `build.gradle` (and change `versionName`, for example 1.6.1), run `./build.sh`, then `./sign-release.sh` again. Never change the app ID `com.flyhigh.spacebufflunga`.
