"""Builds Brand V OS logo and installer assets from the icons in "OS Icon/".

Run from anywhere:  python3 packaging/make-brand-assets.py
Needs Pillow (pip install pillow).

Writes:
  images/brand/brandv-logo-{64,256,512}.png  used by the OS page (favicon, dock, About, menus)
  packaging/desktop/build/icon.png           app icon for the Mac, Windows and Linux installers
  packaging/desktop/build/installerSidebar.bmp, uninstallerSidebar.bmp   Windows installer art
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
MASTER = ROOT / "OS Icon" / "BrandVOS_ICON.png"
APP_ICON = ROOT / "OS Icon" / "BrandVOS_ICON512.png"
BRAND_DIR = ROOT / "images" / "brand"
BUILD_DIR = ROOT / "packaging" / "desktop" / "build"


def square_logo(image):
    """Crops to the visible logo and centers it on a transparent square."""
    box = image.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox() or (0, 0, *image.size)
    logo = image.crop(box)
    side = max(logo.size)
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    canvas.paste(logo, ((side - logo.width) // 2, (side - logo.height) // 2), logo)
    return canvas


def font(size, bold=False):
    candidates = [("/System/Library/Fonts/Helvetica.ttc", 1 if bold else 0),
                  ("C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf", 0),
                  ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 0)]
    for path, index in candidates:
        try:
            return ImageFont.truetype(path, size, index=index)
        except OSError:
            continue
    return ImageFont.load_default()


def sidebar(logo):
    """164x314 Windows installer sidebar: dark background, logo, name and year."""
    art = Image.new("RGB", (164, 314), (11, 15, 20))
    mark = logo.resize((124, 124), Image.LANCZOS)
    art.paste(mark, (20, 76), mark)
    draw = ImageDraw.Draw(art)
    for text, size, bold, y, color in (("Brand V OS", 19, True, 218, (235, 245, 250)), ("2026", 14, False, 244, (150, 160, 175))):
        face = font(size, bold)
        width = draw.textlength(text, font=face)
        draw.text(((164 - width) / 2, y), text, font=face, fill=color)
    return art


def main():
    if not MASTER.exists():
        raise SystemExit(f"Master icon not found: {MASTER}")
    if not APP_ICON.exists():
        raise SystemExit(f"App icon not found: {APP_ICON}")
    logo = square_logo(Image.open(MASTER).convert("RGBA"))
    BRAND_DIR.mkdir(parents=True, exist_ok=True)
    for size in (64, 256, 512):
        logo.resize((size, size), Image.LANCZOS).save(BRAND_DIR / f"brandv-logo-{size}.png", optimize=True)
    BUILD_DIR.mkdir(parents=True, exist_ok=True)
    Image.open(APP_ICON).convert("RGBA").save(BUILD_DIR / "icon.png", optimize=True)
    art = sidebar(logo)
    art.save(BUILD_DIR / "installerSidebar.bmp")
    art.save(BUILD_DIR / "uninstallerSidebar.bmp")
    print(f"Brand files rebuilt from {MASTER.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
