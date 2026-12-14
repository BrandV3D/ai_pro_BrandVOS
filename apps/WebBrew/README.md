# WebBrew

WebBrew is a responsive, installable browser-inspired home screen for desktop and mobile. It uses only browser APIs and local files; there is no build step or package installation.

## Run locally

Serve this folder over HTTP (service workers and PWA installation require a secure context):

```sh
npx serve .
```

Open the printed local URL. On a supported browser, use its install option to add WebBrew to the desktop or Android home screen.

## Installers

Built installers go in `dist/`:

| Platform | File | Install |
| --- | --- | --- |
| macOS (any Mac) | `WebBrew-<version>-mac-universal.dmg` | Open the DMG and drag WebBrew to Applications. Runs natively on Apple silicon and Intel. |
| macOS (Apple silicon) | `WebBrew-<version>-mac-arm64.dmg` | Same as above, smaller download. |
| macOS (Intel) | `WebBrew-<version>-mac-x64.dmg` | Same as above, smaller download. |
| Windows (any PC) | `WebBrew-Setup-<version>-windows-universal.exe` | Run the setup wizard; it installs the right version for the PC. |
| Windows (x64) | `WebBrew-Setup-<version>-windows-x64.exe` | Same as above, smaller download. |
| Windows on ARM | `WebBrew-Setup-<version>-windows-arm64.exe` | Same as above, smaller download. |
| Android / Android TV | `WebBrew-<version>-android.apk` | Sideload the APK (allow installs from unknown sources). It also appears on the Android TV / NVIDIA SHIELD TV home screen. |

The desktop app registers itself for `.html` and `.htm` files, so you can choose **Open With → WebBrew**. Local files are shown in a sandboxed frame through a private `webbrew-local://` address that only serves folders you've opened a file from. In the web and Android versions, opened files are temporary copies, and pages from other sites can only be saved from the desktop app.

The installers aren't code-signed by Apple or Microsoft yet, so the first launch shows a warning: on macOS, right-click WebBrew → **Open**; on Windows, choose **More info → Run anyway**.

To rebuild:

```sh
# macOS + Windows (from packaging/desktop)
npm install && npm run dist && npx electron-builder --mac --universal

# Android (from packaging/mobile; needs JDK 21 and the Android SDK)
npm install && npm run sync
cd android && ./gradlew assembleRelease   # → app/build/outputs/apk/release/app-release.apk
```

Android release builds are signed with `packaging/mobile/signing/webbrew-release.jks`. Back up that keystore and `keystore.properties` somewhere safe and never share them: future updates must be signed with the same key to install over the existing app.

## Included in this preview

- Responsive browser-style shell, tabs, search/address bar, back/forward, and home navigation
- Standard, Future, and Classic themes
- Locally stored bookmarks, recent pages, open tabs, and theme selection
- Quick links, game discovery cards, and a Steam upcoming-games search
- Open and save HTML documents: **Open HTML** (Ctrl/⌘+O, or drag a file onto the window) and **Save HTML** (Ctrl/⌘+S in the desktop app)
- Desktop right-click menu: save a page or link as HTML, save or copy images, open links in WebBrew or your default browser, copy addresses
- Video Streaming page with bookmarkable 4K streaming sites and NVIDIA SHIELD TV (Android TV) tips
- Hi-Res Music page with bookmarkable links to Qobuz, TIDAL, NativeDSD, HDtracks, Presto Music, and more
- Offline caching of the WebBrew app shell

## Important scope

WebBrew is a web app, not a standalone Chromium/Firefox browser. A web app cannot replace the host browser engine or manage its tabs, general cache, history, downloads, or hardware acceleration. External sites may block embedded previews; open those sites in the host browser instead.

Google sign-in and account sync require an OAuth client, a secure backend, and configured redirect URLs; the preview only opens Google's sign-in page. The game cards are illustrative examples, not live release listings; visit Steam to verify dates and popularity. Flash has been discontinued by browsers and is not included; legacy Flash games need a separately licensed, safely sandboxed emulator integration.
