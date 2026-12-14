#!/bin/bash
# Builds the Brand V OS bootable .iso from a Mac, Windows (WSL) or Linux computer using Docker.
# Usage: packaging/bootable/build.sh [amd64|arm64]   (default amd64, for normal PCs and Intel Macs)
# Needs: Docker (Docker Desktop, OrbStack or Colima) and about 10 GB of free disk space.
# Build the Linux AppImage first: cd packaging/desktop && npm run dist:linux
set -euo pipefail

ARCH="${1:-amd64}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
VERSION="$(node -p "require('$ROOT/packaging/desktop/package.json').version")"
case "$ARCH" in
  amd64) APPIMAGE_NAME="BrandVOS-2026-$VERSION-linux-x86_64.AppImage" ;;
  arm64) APPIMAGE_NAME="BrandVOS-2026-$VERSION-linux-arm64.AppImage" ;;
  *) echo "Architecture must be amd64 or arm64" >&2; exit 1 ;;
esac

if [ ! -f "$ROOT/dist/$APPIMAGE_NAME" ]; then
  echo "Missing dist/$APPIMAGE_NAME. Build it first: cd packaging/desktop && npm run dist:linux" >&2
  exit 1
fi
if ! command -v docker >/dev/null; then
  echo "Docker is needed to build the bootable edition. Install Docker Desktop, OrbStack or Colima." >&2
  exit 1
fi

# live-build mounts file systems while it builds, so the container needs --privileged.
docker run --rm --privileged --platform "linux/$ARCH" \
  -v "$ROOT:/brandvos" \
  debian:bookworm \
  bash /brandvos/packaging/bootable/build-in-container.sh "$ARCH" "/brandvos/dist/$APPIMAGE_NAME" /brandvos/dist
