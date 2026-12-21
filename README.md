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

All three cards call public HTTPS hosts — there is no local server, no custom CA, and no debug network-security config to set up.

## What the three cards show

| Card | Host | Expected |
| --- | --- | --- |
| Cloudflare trace (public) | `https://www.cloudflare.com` | `compatible` on hybrid-capable platforms (iOS 26+, newer Conscrypt) with `X25519MLKEM768`; `not-compatible` on iOS 18 / Android 16 emulator (`X25519`, a real classical fallback) |
| TLS 1.2-only host (public) | `https://www.genius.com` | Always `not-compatible` (`X25519`, `TLSv1.2`): a real public Cloudflare-proxied host with TLS 1.3 disabled, so it refuses hybrid key exchange and falls back to classical even for hybrid-capable clients |
| No trace endpoint | `https://github.com` | Always `unknown` (reason `http-error`: `/cdn-cgi/trace` returns 404 HTML, so there is no `kex`) |

Screenshots in [`screenshots/`](screenshots):

- `ios-27.0-all-three-states.png` — compatible (`cloudflare.com`) + not-compatible (`genius.com`) + unknown (`github.com`) on one screen.
- `ios-26.5-all-three-states.png` — same on iOS 26.5.
- `ios-18.0-classical-fallback.png` — Cloudflare really falls back to classical X25519 (`not-compatible`) because iOS 18 does not offer ML-KEM; the `genius.com` card is also `not-compatible` (TLS 1.2).
- `android-16-classical-fallback.png` — Android 16 emulator (Conscrypt `360527520`, no ML-KEM group even with the property) also really falls back to X25519 on Cloudflare.

## Run it

1. Install JS dependencies (the library comes straight from GitHub):

   ```sh
   npm install
   ```

   For iOS, run `cd ios && pod install` after `npm install` if `Pods/` is missing.

2. Start Metro:

   ```sh
   npm start
   ```

3. In another terminal, run a platform:

   ```sh
   npm run android   # Android emulator/device
   npm run ios       # iOS simulator
   ```

   An Android emulator reaches Metro through `adb reverse tcp:8081 tcp:8081` (or `adb reverse` added automatically by `run-android`). No other setup is needed.

4. Unit test the sample:

   ```sh
   npm test
   ```

## Notes

- **Why `genius.com`?** It is a genuine public server that still serves TLS 1.2 only on Cloudflare's edge. Probing it from a hybrid-capable client negotiates `X25519` (`tls=TLSv1.2`), so the sample can show `not-compatible` without any local test server. If that site ever turns on TLS 1.3, it will become `compatible` on capable devices; any other public Cloudflare-proxied host with TLS 1.3 disabled behaves the same way.
- Everything is a real probe through the platform's default `fetch` stack: no mocked statuses, no certificate overrides, no pinning bypass. Live public hosts can be slow or unreachable; failures show `unknown` with a reason instead of guessing.
- The Android emulator used here exposes Conscrypt `360527520`, which has no ML-KEM named group, so the `jdk.tls.namedGroups` property does not produce hybrid on that image. On devices with a newer Conscrypt APEX the same code negotiates `X25519MLKEM768` and the Cloudflare card becomes `compatible`. See the library README for details and limits.
