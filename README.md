# pqc-connection-sample

React Native 0.89 sample that adopts [`react-native-pqc-connection`](https://github.com/ehsanexe/react-native-pqc-connection) with one hook per URL and renders all three states:

```tsx
const { status, info, isChecking, refresh } = usePqcConnection();
// default: https://www.cloudflare.com/cdn-cgi/trace
```

Pass a complete HTTPS URL to probe something else:

```tsx
const custom = usePqcConnection('https://www.genius.com/cdn-cgi/trace');
```

The whole integration is the dependency + the `import` above + the Android `System.setProperty("jdk.tls.namedGroups", ...)` line in `android/app/src/main/java/com/pqcpoc/MainApplication.kt` (same as the POC).

All three cards call public HTTPS URLs — no local server, no custom CA, no debug network-security config.

## What the three cards show

| Card | URL | Expected |
| --- | --- | --- |
| Cloudflare trace (default) | *no URL passed* → `https://www.cloudflare.com/cdn-cgi/trace` | `compatible` on hybrid-capable platforms (iOS 26+, Android 17 emulator with the property) with `X25519MLKEM768`; `not-compatible` on iOS 18 (`X25519`, a real classical fallback) |
| TLS 1.2-only host (public) | `https://www.genius.com/cdn-cgi/trace` | Always `not-compatible` (`X25519`, `TLSv1.2`): a real public Cloudflare-proxied host with TLS 1.3 disabled, so it refuses hybrid key exchange even for hybrid-capable clients |
| No trace endpoint | `https://github.com/cdn-cgi/trace` | Always `unknown` (reason `http-error`: 404 HTML, no `kex`) |

Screenshots in [`screenshots/`](screenshots):

- `ios-27.0-all-three-states.png` — compatible (`cloudflare.com`) + not-compatible (`genius.com`) + unknown (`github.com`) on one screen.
- `ios-26.5-all-three-states.png` — same on iOS 26.5.
- `ios-18.0-classical-fallback.png` — Cloudflare really falls back to classical X25519 (`not-compatible`) because iOS 18 does not offer ML-KEM.
- `android-17-all-three-states.png` — Android 17 emulator (API 37, Conscrypt `370399999`, `jdk.tls.namedGroups` set) negotiates `X25519MLKEM768` on Cloudflare, `X25519` on `genius.com`, and `unknown` on `github.com`.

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

4. Unit test the sample:

   ```sh
   npm test
   ```

## Notes

- **The argument is a whole URL, not a host.** Omit it to use Cloudflare's trace URL; pass any other complete HTTPS URL to call that URL instead. The URL must return Cloudflare-trace-style `kex=`/`tls=` lines.
- **Why `genius.com`?** It is a genuine public server that still serves TLS 1.2 only on Cloudflare's edge, so it drops to `X25519` even from a hybrid-capable client. If that site enables TLS 1.3 later, it will become `compatible` on capable devices.
- Everything is a real probe through the platform's default `fetch` stack: no mocked statuses, no certificate overrides, no pinning bypass. Failures show `unknown` with a reason instead of guessing.
- The Android 17 emulator used here exposes Conscrypt `370399999`. With `jdk.tls.namedGroups` set before `loadReactNative(this)` it negotiates `X25519MLKEM768` and the Cloudflare card shows `compatible`. On devices with an older Conscrypt APEX that lacks the group, the same code falls back to classical (`not-compatible`). See the library README for details and limits.
