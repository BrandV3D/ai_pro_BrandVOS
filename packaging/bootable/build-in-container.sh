#!/bin/bash
# Builds the Brand V OS bootable .iso. Runs as root inside a Debian 12 container (see build.sh) or on a Debian machine.
# Usage: build-in-container.sh <amd64|arm64> <path to the matching Brand V OS AppImage> <output folder>
set -euo pipefail

ARCH="$1"
APPIMAGE="$2"
OUT="$3"
HERE="$(cd "$(dirname "$0")" && pwd)"
WORK=/tmp/brandvos-live

apt-get update
apt-get install -y --no-install-recommends live-build ca-certificates
if [ "$ARCH" = "arm64" ]; then BOOTLOADERS="grub-efi"; else BOOTLOADERS="grub-efi,syslinux"; fi

rm -rf "$WORK"
mkdir -p "$WORK" "$OUT"
cp -a "$HERE/config" "$WORK/config"
mkdir -p "$WORK/config/includes.chroot/opt/brandvos"
cp "$APPIMAGE" "$WORK/config/includes.chroot/opt/brandvos/BrandVOS.AppImage"
chmod 755 "$WORK/config/hooks/normal/"*.hook.chroot

cd "$WORK"
lb config \
  --distribution bookworm \
  --architecture "$ARCH" \
  --archive-areas "main contrib non-free-firmware" \
  --binary-images iso-hybrid \
  --bootloaders "$BOOTLOADERS" \
  --uefi-secure-boot enable \
  --debian-installer none \
  --iso-application "Brand V OS" \
  --iso-volume "BRANDVOS" \
  --iso-publisher "Brand V OS" \
  --bootappend-live "boot=live components quiet splash username=brandv hostname=brandvos locales=en_US.UTF-8" \
  --memtest none

lb build

ISO="$(ls "$WORK"/*.iso | head -n 1)"
cp "$ISO" "$OUT/BrandVOS-2026-bootable-$ARCH.iso"
echo "Built $OUT/BrandVOS-2026-bootable-$ARCH.iso"
