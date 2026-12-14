#!/bin/bash
# Boots the Brand V OS .iso in a QEMU virtual machine (install QEMU with: brew install qemu).
# Usage: packaging/bootable/test-vm.sh [amd64|arm64]
set -euo pipefail

ARCH="${1:-amd64}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
ISO="$ROOT/dist/BrandVOS-2026-bootable-$ARCH.iso"
[ -f "$ISO" ] || { echo "Missing $ISO. Run packaging/bootable/build.sh $ARCH first." >&2; exit 1; }

if [ "$ARCH" = "arm64" ]; then
  FIRMWARE="$(brew --prefix qemu 2>/dev/null)/share/qemu/edk2-aarch64-code.fd"
  ACCEL=$([ "$(uname -s)-$(uname -m)" = "Darwin-arm64" ] && echo "-accel hvf -cpu host" || echo "-cpu max")
  exec qemu-system-aarch64 -machine virt $ACCEL -smp 4 -m 4096 \
    -bios "$FIRMWARE" -device virtio-gpu-pci -device qemu-xhci -device usb-kbd -device usb-tablet \
    -display default,show-cursor=on -nic user,model=virtio-net-pci -cdrom "$ISO"
fi
exec qemu-system-x86_64 -smp 4 -m 4096 -vga virtio -usb -device usb-tablet \
  -nic user,model=virtio-net-pci -cdrom "$ISO"
