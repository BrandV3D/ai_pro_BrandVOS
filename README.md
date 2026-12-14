<p align="center"><img src="OS%20Icon/BrandVOS_ICON512.png" alt="Brand V OS app icon" width="160"></p>

# Brand V OS

Brand V OS is an early, browser-based desktop prototype created for Brandon Volpe. It runs locally in a current desktop or mobile browser on Mac and PC; it is not a bootable operating system or virtual machine yet.

## Run it

Open `index.html` in a browser. No build step or dependencies are required.

Each app window has custom minimize, maximize, and full-screen controls. Minimized windows can be restored from the taskbar; Esc exits full screen or closes open windows.

## BrandV OS themes

Use the theme buttons in the upper-right or Start menu to switch among Mac, Windows, and Orb. Theme previews use the supplied images in `images/M/`, `images/W/`, and `images/orb/`; Orb Studio also uses the spatial reference artwork and renders a lightweight constellation preview.

Orb Studio calls a 1,000,000-Orb system one Gal, with a maximum of 3,000,000 Lins. Its inputs can represent those limits, while the live canvas intentionally draws at most 180 Orbs and 540 Lins to keep the browser responsive.

## Apps and desktop backgrounds

The desktop includes shortcuts for all 27 starter operating-system apps and 15 utilities; scroll the desktop shortcut area to reach the full list. Included apps, installed `.bvs` apps, and apps added from the computer in the desktop edition also get shortcuts. Open **Apps & Utilities** from its desktop shortcut or the taskbar to browse the catalog. The app catalog uses the supplied icon sheet. File Explorer, Recycle Bin, Calculator, Calendar, Notes, Paint, local contacts and mail drafts, browser links, local cloud-vault storage, and the included utilities have basic browser-based interactions. Terminal commands are simulated; Cloud Drive is local-only, Network's offline switch is simulated, and system/disk tools cannot inspect or control the host computer.

Open **Settings** to switch themes or choose from 20 built-in abstract backgrounds. PNG, JPEG, WebP, and GIF backgrounds can also be added and are saved in this browser (2 MB maximum per image). The project introduction is in Settings rather than the center of the desktop.

## Files and music

The prototype can create, edit, save, import, and download `.bv` and `.bmv` files. Its own workspace is stored in the browser's local storage on the current device and browser. Use Import and Download to move files between browsers or devices.

Both extensions currently use UTF-8 JSON with this shape:

```json
{
  "format": "brandvos",
  "formatVersion": 1,
  "extension": "bv",
  "name": "Example note",
  "content": "Your text goes here.",
  "updatedAt": "2026-12-12T00:00:00.000Z"
}
```

`.bv` is the Brandon Volpe note extension; `.bmv` is the Brandon Michael Volpe document extension. Starter examples are in `examples/`.

The desktop's Music shortcut and the `music` folder in My Files open a player for audio tracks in `music/`. No tracks are bundled: add your own original or properly licensed audio files to that folder and list them in `musicTracks` in `index.html`.

`photos/`, `videos/`, and `media/` are included as starter folders and appear in My Files. Choose files from the matching folder window to preview them in the browser; this browser prototype does not move or persist those selected media files.

## Folder icons

Select the image button beside a folder in My Files to open the 200-icon catalog based on `icons/icons.jpeg`. Each folder has its own saved icon. Use **Add icon image** to add a custom image; BrandV OS resizes it for the icon library and saves it in this browser so it can also be reused on other folders.

## BV Code and .bvs apps (2026 1.0.1)

**BV Code** is Brand V OS's code editor for building apps that run inside Brand V OS. Open it from the desktop or from Apps & Utilities.

- **Files** on the left, the editor in the middle, and a live **Preview** on the right. Changes save automatically in this browser. Press Ctrl/⌘+Enter to refresh the preview.
- **AI Assistant** connects to the AI provider you choose, with your own API key:
  - **Claude (Anthropic)**: an API key from the Claude Console. The default model is `claude-opus-5-5`.
  - **Gemini (Google)**: an API key from Google AI Studio. The default model is `gemini-2.5-flash`, and you can change it.
  - **GitHub Models**: GitHub Copilot has no public API for other editors, so BV Code uses GitHub Models with a personal access token that has `models:read`. GitHub may block requests sent directly from a browser page.

  The assistant sees your project files. When it proposes new file contents, choose **Apply** to update the project, or **Undo** to revert. Keys go only to the provider you pick. They are stored in this browser only if you tick **Remember keys on this device**, and stored keys are not encrypted.
- **Build .bvs** downloads the app as a `.bvs` file. **Install** adds it to Apps & Utilities → Installed apps. **Open .bvs** loads a package into the editor.

A `.bvs` file is the Brand V OS app installer format: UTF-8 JSON that holds the app's text files.

```json
{
  "format": "brandvos-app",
  "formatVersion": 1,
  "extension": "bvs",
  "id": "user.hello-brand-v",
  "name": "Hello Brand V",
  "icon": "🚀",
  "version": "1.0.0",
  "entry": "index.html",
  "files": { "index.html": "...", "style.css": "...", "app.js": "..." },
  "createdWith": "BV Code 2026 1.0.1",
  "updatedAt": "2026-12-12T00:00:00.000Z"
}
```

File names may use letters, numbers, dots, dashes, and underscores, and must end in `.html`, `.css`, `.js`, `.json`, `.txt`, `.md`, or `.svg`. A package can be at most 2 MB. When the app runs, the CSS and JS files linked from `index.html` are inlined, and the app runs in a sandboxed frame. It can run scripts, forms, and dialogs, but it cannot read Brand V OS files, settings, or storage. Use **Install a .bvs file** in Apps & Utilities to install a package someone shares with you. `examples/Hello-Brand-V.bvs` is a starter app.

## Desktop installers

Installers are built with Electron from `packaging/desktop` and written to `dist/`:

| Platform | File |
| --- | --- |
| macOS (Apple silicon and Intel) | `BrandVOS-2026-<version>-mac-universal.dmg` |
| Windows (x64 and ARM64) | `BrandVOS-2026-Setup-<version>-windows-universal.exe` |
| Linux x64 / ARM64 (any distribution) | `BrandVOS-2026-<version>-linux-x86_64.AppImage`, `-linux-arm64.AppImage` |

The installers are not notarized or code-signed for public distribution, so the first launch shows a warning. On macOS, right-click the app and choose **Open**. On Windows, choose **More info → Run anyway**. On Linux, mark the AppImage as executable (`chmod +x`) and run it. The first time it opens, Brand V OS offers to install itself: it copies itself to `~/Applications` and adds Brand V OS to your app menu.

### Apps from your computer (App Installer)

In the desktop edition, App Installer adds apps made for the computer Brand V OS is running on:

- **macOS:** `.app` apps; `.dmg` and `.pkg` installers open in macOS.
- **Windows:** `.exe` apps and Start menu shortcuts; `.exe`, `.msi` and `.msix` installers open in Windows.
- **Linux:** AppImages are copied to `~/Applications`, added to the app menu and opened. `.flatpakref` files install through Flatpak. `.deb` and `.rpm` packages open in your system's software installer. **Find installed apps** lists apps from the app menu, Flatpak, Snap and `~/Applications`.

Apps for a different system (for example a Windows `.exe` on Linux) can't run, and App Installer says so.

To rebuild (Node.js required):

```sh
cd packaging/desktop
npm install
npm run dist        # or dist:mac, dist:win, dist:linux
```

## License

Brand V OS is open source under the [Apache License 2.0](LICENSE). See [NOTICE](NOTICE) for attribution. Copyright 2026 Brandon Michael Volpe.

The transparent Brand V OS mark is `OS Icon/BrandVOS_ICON.png`; the square app icon is `OS Icon/BrandVOS_ICON512.png`. The desktop app and included-app cards use the square icon, while the page, menus, and installer branding use the transparent mark where appropriate. To regenerate platform assets, run `python3 packaging/make-brand-assets.py`. Section 6 of the Apache License does not grant permission to use the Brand V name or logo, except to describe where the software comes from.
