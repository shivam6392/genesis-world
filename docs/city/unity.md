# Unity and cross-platform clients

## Status

The repository's browser client and backend are the first shared city implementation. Unity client source, if present, is a development foundation. A Unity Editor, licensed installation, platform modules, signing credentials and actual target-device tests are separate prerequisites; there is no claim of a compiled or distributed native product without verified build artifacts.

## Project setup

Use the Unity Editor version recorded in the native project, rather than automatically upgrading or importing unknown packages. Install the Editor using Unity Hub with only required build support. Open the project's recorded folder in Hub. Enable a development scene, set the API base address to the running local backend (e.g. `http://localhost:3001` on desktop), and run in Editor. On an emulator or physical phone, use an explicitly configured reachable development endpoint; production uses HTTPS and no embedded shared secrets.

Render the server-owned catalog and structures. Keep placement previews local, then submit validated commands to the server. The authoritative balance must only change after a successful server response. Architecture should separate data DTOs, networking, world scene renderer, camera/controller and UI. Begin with a procedural scene using reusable primitives; add licensed art, baked lighting, PBR textures, occlusion culling, level of detail and object pooling incrementally.

## Distribution checklist

Unity 6 supports platform profiles via File > Build Profiles; add the target and install required modules through Hub. See [official build profiles](https://docs.unity3d.com/6000.0/Documentation/Manual/create-build-profile.html).

| Target | Build and verification prerequisites | Deliverable when verified |
| --- | --- | --- |
| Windows | Windows Build Support; graphics/frame-time and signed-distribution checks | Player executable + data, zip or installer |
| macOS | macOS support; signing/notarization as applicable, Apple target test | .app zip or signed installer |
| Linux | Linux support; distro/driver validation, packaging permissions | Player archive |
| Android | Android support, SDK/NDK/JDK; touch, storage/network and device/emulator test | Debug APK for development; signed AAB for store |
| iOS | iOS Build Support, compatible macOS/Xcode signing, device testing | Xcode project and approved signed build |
| Web | Existing React/Three.js web experience; optional Unity Web target after benchmarking | HTTPS hosted static assets plus city API |

Apple/platform/store enrollment, signatures and any payment require authorized accounts and approval. Do not use fake certificates or claim release approval. Record Editor version, commit SHA, target hardware/OS, configuration, tests, artifact digest and known limitations for each build. Install only trusted Unity packages and license-compatible assets.

Unity runtime and third-party assets retain their respective terms; GENESIS source licensing does not grant redistribution rights to bundled proprietary engine components or third-party packages. Source and binary distribution must comply with the relevant terms.
