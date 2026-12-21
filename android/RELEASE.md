# Releasing Giant Leap on Google Play

This is for whoever uploads the app. It needs a Mac or PC with Java (any JDK 17 or newer, or the one inside Android Studio).

## 1. Get the files

- `GiantLeap.aab`: the app bundle, built by `./build.sh` in this folder (it also makes `GiantLeap.apk`, a test build you can install straight onto a phone)
- `store/`: icon, feature graphic, screenshots and `LISTING.md` with all the store text
- `../PRIVACY.md`: the privacy policy (Play needs a public link to it)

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

It asks for the key password and makes `GiantLeap-signed.aab`. That is the file to upload.

## 4. Upload

1. In the Play Console, create the app: name Giant Leap, Game, Free.
2. Accept **Play App Signing** when asked (Google keeps the app signing key, your upload key just proves the upload is yours).
3. Create a release (start with **Internal testing** to try it on a few phones), and upload `GiantLeap-signed.aab`.
4. Fill in the store listing, graphics and App content from `store/LISTING.md`.
5. New personal developer accounts must run a closed test with testers for 14 days before production. Organisation accounts can go straight to production.

## Updates later

Before building an update, raise `android:versionCode` by one in `AndroidManifest.xml` (and change `android:versionName`, for example 1.0.1), run `./build.sh`, then `./sign-release.sh` again. Never change the app ID `com.flyhigh.giantleap`.
