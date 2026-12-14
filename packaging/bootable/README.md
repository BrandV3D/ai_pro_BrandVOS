# Brand V OS bootable edition

This folder builds a bootable `.iso` of Brand V OS. Write it to a USB stick, start a PC from it, and the computer boots straight into Brand V OS, full screen, with no other desktop.

## How it works

Brand V OS is a desktop that runs in a browser engine, so it needs a system underneath to run the hardware (graphics, Wi-Fi, sound, disks). The bootable edition uses a small Debian 12 Linux for that, the same approach Chromebooks and kiosks use:

1. The PC boots Debian (works with Secure Boot, using Debian's signed boot loader).
2. The user `brandv` is logged in automatically on the first screen.
3. `cage`, a display program that shows exactly one app, starts Brand V OS full screen (`BRANDVOS_KIOSK=1`).
4. When Brand V OS is closed, the computer shuts down.

Linux apps added in App Installer open full screen over Brand V OS; closing them returns to Brand V OS. Flathub is set up for Flatpak apps.

## Build the .iso

You need Docker (Docker Desktop, OrbStack or Colima) and about 10 GB of free disk space.

```sh
cd packaging/desktop && npm run dist:linux      # builds the Linux AppImages into dist/
cd ../..
packaging/bootable/build.sh amd64               # normal PCs and Intel Macs
packaging/bootable/build.sh arm64               # ARM computers and virtual machines on Apple Silicon Macs
```

The result is `dist/BrandVOS-2026-bootable-amd64.iso` (or `-arm64.iso`).

## Try it

- **In a virtual machine:** `brew install qemu`, then `packaging/bootable/test-vm.sh amd64` (or `arm64`, which is much faster on an Apple Silicon Mac). UTM and VirtualBox can also boot the .iso.
- **On a PC:** write the .iso to a USB stick with balenaEtcher or Raspberry Pi Imager, then start the PC from the USB stick (usually F12, F11 or Esc at power-on).

Apple Silicon Macs can't boot it directly; use a virtual machine there.

## Troubleshooting

- **Ctrl+Alt+F2** opens a terminal on the second console. Log in as `brandv` with the password `live`. Use `nmtui` to join Wi-Fi.
- **Ctrl+Alt+F1** returns to Brand V OS.
- To get a terminal instead of a shutdown when Brand V OS closes, create `/etc/brandvos/stay-on-exit`.

## Files

| File | What it does |
| --- | --- |
| `build.sh` | Builds the .iso in a Debian 12 Docker container |
| `build-in-container.sh` | The live-build steps (also runs on a Debian computer as root) |
| `config/package-lists/brandvos.list.chroot` | Packages in the system: display, drivers, sound, Wi-Fi, fonts |
| `config/hooks/normal/0500-brandvos.hook.chroot` | Unpacks Brand V OS into `/opt/brandvos/app` and adds Flathub |
| `config/includes.chroot/usr/local/bin/brandvos-session` | Starts Brand V OS full screen, then shuts down when it closes |
| `config/includes.chroot/etc/skel/.bash_profile` | Starts the session on the first console after automatic login |
| `test-vm.sh` | Boots the .iso in QEMU |

## Still to do

The bootable edition starts Brand V OS, but some settings in Brand V OS are still simulated. Next steps:

- **System settings:** connect Wi-Fi, volume, brightness, shut down and restart in Brand V OS to the real system (NetworkManager, PipeWire, systemd).
- **Files:** show the real home folder in My Files.
- **Install to disk:** today the system runs from the USB stick and forgets changes at shutdown. Add an installer, or a persistence partition, to keep apps and files.
- **Boot splash:** show the Brand V logo while starting (Plymouth theme and GRUB background).
- **Updates:** update the system and Brand V OS from Update Center.
