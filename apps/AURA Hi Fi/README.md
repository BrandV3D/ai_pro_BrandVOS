# AURA HIFI

A local DSF player for macOS and Windows. The desktop app uses Electron's
embedded browser; no separate browser or internet connection is needed to play
files.

## Install and play

- **macOS:** Open the macOS DMG, drag AURA HIFI to Applications, then open it.
  The locally built app is unsigned and not notarized. macOS may block it on
  first launch; use Finder's Open command and follow the macOS security prompt
  if you trust the build. The standard build targets Apple silicon; an Intel
  build can be made with `npm run dist:mac:intel`.
- **Windows:** Run the Windows setup executable and follow its prompts. The
  locally built installer is unsigned, so SmartScreen may show a warning.

The desktop window follows the reference image's proportions and scales to
fit the primary display. Drag any non-interactive area to move it; the standard macOS
window controls are on the left and the standard Windows controls are on the
right. The window is fixed-size and the aurora theme remains inside the player.

Choose **Library**, add one or more audio files, then select a track. Playback
starts after local decoding or conversion finishes. The desktop library remembers up to 100
tracks between launches; it stores file paths rather than copying the audio.
Moved, disconnected, or deleted files are shown as unavailable and can be
removed from the library. Reconnect or restore a file to its original location
to play it again. The browser-only version keeps the library for the current
session. The original files are not modified or uploaded. The supplied track
is not bundled into the installer; select it from the project folder.

Previous and Next play the preceding or following available track, even when
playback is paused. They do not wrap at the ends of the library. With shuffle
on, Next selects another random track and Previous returns through playback
history. Automatic playback advances through the library, and repeat repeats
the current track. The settings dialog controls automatic advancement and the
dim level.

Long track titles scroll within the player without changing its size. When
reduced motion is enabled, focus the title and scroll it horizontally instead.
The visualizer shows a waveform of the decoded track and live left/right
output level meters after volume, mute, dim, and effects. Mono is shown in
both channels. The visualizer button hides or shows both.

The effect menu offers 12 equalizer presets, plus No Effect. Presets adjust
bass, midrange and treble, with headroom for boosts. The eight DSD conversion
filters range from Standard to Relaxed with progressively earlier high-frequency
rolloff; the original Standard and Soft settings are unchanged. Changing the
DSD filter reconverts the current track and restores its position. The audio
output menu can select outputs exposed by the browser or Electron; when device
selection is unsupported or restricted, choose the output in system sound
settings instead.

Supported inputs include uncompressed stereo DSF and DSDIFF (`.dff`) from
DSD64 through DSD1024, MP3, FLAC, WAV, uncompressed AIFF, and ALAC in `.m4a`
or `.mp4` containers. DXD-rate PCM can be opened in these PCM containers.
The browser decodes MP3, WAV, and FLAC; actual support for unusual codec
variants depends on the browser. ALAC and AIFF use the included Aurora.js and
alac.js decoders; see `THIRD-PARTY-NOTICES.txt` and `APACHE-2.0.txt`.

SACD ISO images and DST-compressed DSD are **not supported**. Extract an SACD
image using a compatible external tool and add its uncompressed stereo DSF or
DFF tracks instead. Multichannel DSD is not supported.

DSD is converted to filtered 44.1 or 48 kHz PCM for playback. Other inputs are
decoded to PCM and may be resampled by the browser or operating system. This
is not native DSD, DoP, or bit-perfect output. The logo's bit-perfect text is
part of the supplied artwork, not a feature claim. Preparing long files
requires memory and can take time.

## Development

Install Node.js and run `npm ci`, then `npm start`. Run `npm test` for the
conversion tests. To create installers, run `npm run dist:mac` on macOS and
`npm run dist:win` (Windows packaging may require platform-specific build
tools). Build outputs are in `dist/`. Signing and notarization require the
appropriate developer certificates and are not configured.

The project keeps the player in `index.html`, audio processing in
`dsd-worker.js` and `audio-visuals.js`, desktop integration in `desktop/`,
and tests in `tests/`. Runtime artwork is in `assets/`; installer artwork is
in `build/`. `audio-codecs.bundle.js` is generated from `audio-codecs.cjs` by
the codec build script. `dist/` contains generated installers and unpacked
apps, including older versions; remove or archive unwanted builds manually
only after checking which ones you need. The sample audio and source images
are kept in their original locations, so existing library paths remain valid.
