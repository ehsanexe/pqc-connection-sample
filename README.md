# pqc-connection-sample

React Native 0.89 sample that adopts [`react-native-pqc-connection`](https://github.com/ehsanexe/react-native-pqc-connection) with one hook per host and renders all three states:

```tsx
const { status, info, isChecking, refresh } = usePqcConnection(host);
```

The whole integration is the dependency +

```tsx
import { usePqcConnection } from 'react-native-pqc-connection';
```

plus the Android `System.setProperty("jdk.tls.namedGroups", ...)` line in `android/app/src/main/java/com/pqcpoc/MainApplication.kt` (same as the POC).

## What the three cards show

| Card | Host | Expected |
| --- | --- | --- |
| Cloudflare trace (public) | `https://www.cloudflare.com` | `compatible` on iOS 26+ (X25519MLKEM768); `not-compatible` on iOS 18 / Android 16 emulator (X25519) |
| Classical-only server (local) | `https://10.0.2.2:8443` (Android) / `https://localhost:8443` (iOS) | Always `not-compatible` (X25519): `openssl s_server` restricted to `-groups X25519` |
| No trace endpoint | `https://github.com` | Always `unknown` (reason `http-error`: 404 HTML, no `kex`) |

Screenshots in [`screenshots/`](screenshots):

- `ios-27.0-all-three-states.png` — compatible + not-compatible + unknown on one screen.
- `ios-26.5-all-three-states.png` — same on iOS 26.5.
- `ios-18.0-classical-fallback.png` — Cloudflare really falls back to classical X25519 (`not-compatible`).
- `android-16-classical-fallback.png` — Android 16 emulator (Conscrypt `360527520`, no ML-KEM group even with the property) also really falls back to X25519.

## Run it

1. Start the local classical-only probe server from the library checkout (port 8443):

   ```sh
   node ../react-native-pqc-connection/examples/classical-probe-server/start.mjs --port 8443
   ```

   This generates a dev CA at `../react-native-pqc-connection/examples/classical-probe-server/certs/ca.pem`.
   The sample already ships that CA as `android/app/src/debug/res/raw/pqc_local_ca.pem` and trusts it in **debug builds only** via `android/app/src/debug/res/xml/network_security_config.xml`.
   If you regenerate the CA (delete `certs` and restart the server), copy the new `ca.pem` there again. The checked-in certs are dev-only test fixtures.

2. Install JS dependencies (the library comes straight from GitHub):

   ```sh
   cd ../pqc-connection-sample && npm install
   ```

3. Start Metro, then run a platform:

   ```sh
   npm start
   npm run android   # emulator; 10.0.2.2 reaches the host machine
   npm run ios       # simulator; trust the CA first:
   # xcrun simctl keychain booted add-root-cert ../react-native-pqc-connection/examples/classical-probe-server/certs/ca.pem
   ```

   For iOS remember `cd ios && pod install` after `npm install` if `Pods/` is missing.

4. Unit test the sample:

   ```sh
   npm test
   ```

## Notes

- The local classical server only matters for the second card. Without it that card is `unknown` (`network-error`) — the library never guesses.
- `android/app/src/debug/...` files are debug-only; a release build would need its own trust/network configuration if you keep a local test server.
- The Android emulator used here exposes Conscrypt `360527520`, which has no ML-KEM named group, so the property does not produce hybrid on that image. On devices with a newer Conscrypt APEX the same code negotiates `X25519MLKEM768` and the Cloudflare card becomes `compatible`. See the library README for details and limits.
