# GENESIS native Unity client

Native Unity project source for the same authoritative city as the browser and PWA, not a separate game world.

## Open and play

1. Install/use Unity **6000.7.1f1** (the version found on the development computer). Open this `unity/` folder as a project in Unity Hub. If Unity offers package resolution, let it finish.
2. Open `Assets/Genesis/Scenes/City.unity` and press **Play**. The scene is deliberately empty: the runtime bootstrap adds the city, camera, environment and controls after it loads. No manual GameObject assembly is required.
3. Select **Server settings** to use an alternative HTTPS city origin, or loopback HTTP when running the server on your development desktop. The default points to the GENESIS Render app; the city API must be deployed there before native mode can load. Never put private credentials into Unity source.
4. Tap **Create guest plot** to obtain a server-issued session and initial virtual property. Select an asset, tap your plot (or left-click), rotate or switch floor, then explicitly confirm placement.
5. Right drag rotates desktop camera; WASD or arrow keys move it; mouse wheel zooms. On mobile use one-finger swipe / two-finger pinch. Property movement is an orbit-camera preview, not a fully animated third-person avatar.
6. The text builder submits supported natural-language requests, shows proposed command coordinates, then asks for confirmation. The server, not Unity, determines ownership, legality, price, collision and persistence.

The four-meter city road gaps contain connected streets, sidewalks, intersection markings, lamps, and illustrative animated traffic. Public plot labels reflect server-supplied name/tier and verified GitHub status. Traffic and infrastructure are NOT server-owned assets or player activity.

The original procedural asset meshes are built from Unity primitives using reusable material instances. Realistic glTF models, asset streaming/LOD, multiplayer avatars, character movement, accessibility and mobile optimization remain roadmap items.

## Synchronization and sessions

The HTTPS JSON contract is `/api/city/guest`, `/world`, `/catalog`, `/me`, `/construction`, `/interpret`, and the public SSE `/events`. Unity listens for world snapshots and polls every four seconds as a recovery path; connections reconnect automatically. The server is authoritative. Placement request IDs are new UUIDs per deliberate operation. Repeating an unchanged failed command reuses its request ID for durable server deduplication; the client does not automatically retry a purchase. Verify server state before changing a failed command. The client never sends a bearer token as construction JSON.

Guest session tokens are **memory-only** and expire according to server policy (8 hours in this alpha). Closing the app loses access to that temporary session, even though the property remains on the server. Permanent sign-in/account linking and OS-backed secure token storage (Android Keystore / iOS Keychain) are not implemented yet. Do not use PlayerPrefs or a plain file for bearer tokens.

API HTTPS is required except loopback HTTP during local development; TLS validation is not disabled. Do not allow cleartext production traffic. The server may sleep or expire under its free-tier hosting plan.

## Native builds

From Unity Editor, use **GENESIS > Configure Native Client**, then:
- **Build Windows Preview** builds to `Builds/Windows/GENESIS.exe` with the Windows build support module.
- **Build Android Development APK** builds to `Builds/Android/GENESIS-development.apk` with Android Build Support, Android SDK/NDK and OpenJDK installed through Unity Hub for the exact editor release. The development build is not a production-signed store package. Release signing, package-store enrollment, device smoke tests and permissions review are separate gates.
- **Export iOS Xcode Project** exports to `Builds/iOS` when iOS Build Support is installed. Building/signing/installing iOS additionally requires a compatible Mac, Xcode, and authorized Apple developer provisioning. Do not commit certificates, provisioning profiles, keystores or signing passwords.

For batch build on the Windows computer with editor installed:
```powershell
& 'C:\Program Files\Unity\Hub\Editor\6000.7.1f1\Editor\Unity.exe' -batchmode -quit -projectPath 'PATH\TO\unity' -executeMethod Genesis.GenesisBuild.Windows -logFile 'PATH\TO\unity-build.log'
```
Run edit mode protocol tests through **Window > General > Test Runner**, or with:
```powershell
& 'C:\Program Files\Unity\Hub\Editor\6000.7.1f1\Editor\Unity.exe' -batchmode -projectPath 'PATH\TO\unity' -runTests -testPlatform EditMode -testResults 'PATH\TO\unity-tests.xml' -logFile 'PATH\TO\unity-test.log'
```

## Verification and limits

The native source includes tests for command serialization, rotated bounds, floor/world coordinate conversion, request IDs and keeping bearer data out of JSON. Unity editor/build/device verification requires a compatible installed editor and target modules; check published test evidence before claiming a build is verified. The source should not be advertised as a published Android/iOS app until the package is built, installed and exercised on-device.

Shared world correctness relies on the city server. For an end-to-end test: create a guest; place an asset on a plot; observe it in the browser and another Unity client; restart the native client and verify the public world still contains the placement. Verify a second user's command cannot mutate the first plot; the server must reject it. This native preview does not yet have secure durable guest login, undo/redo, asset purchases from a real marketplace, GitHub OAuth, or multiplayer character presence.
