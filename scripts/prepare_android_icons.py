"""Populate Capacitor Android mipmap launcher icons from public/icon-512.png & icon-maskable-512.png."""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
RES_DIR = ROOT / "android" / "app" / "src" / "main" / "res"
ICON_ANY = ROOT / "public" / "icon-512.png"
ICON_MASKABLE = ROOT / "public" / "icon-maskable-512.png"

DENSITIES = {
    "mipmap-mdpi": (48, 108),
    "mipmap-hdpi": (72, 162),
    "mipmap-xhdpi": (96, 216),
    "mipmap-xxhdpi": (144, 324),
    "mipmap-xxxhdpi": (192, 432),
}


def main():
    if not RES_DIR.exists():
        raise SystemExit(f"Android res directory not found: {RES_DIR}")
    base_any = Image.open(ICON_ANY).convert("RGBA")
    base_mask = Image.open(ICON_MASKABLE).convert("RGBA")

    for folder, (launcher_px, fg_px) in DENSITIES.items():
        out_dir = RES_DIR / folder
        out_dir.mkdir(parents=True, exist_ok=True)
        base_any.resize((launcher_px, launcher_px), Image.Resampling.LANCZOS).save(
            out_dir / "ic_launcher.png", optimize=True
        )
        base_any.resize((launcher_px, launcher_px), Image.Resampling.LANCZOS).save(
            out_dir / "ic_launcher_round.png", optimize=True
        )
        base_mask.resize((fg_px, fg_px), Image.Resampling.LANCZOS).save(
            out_dir / "ic_launcher_foreground.png", optimize=True
        )
    print("Updated Android launcher icons across all mipmap densities.")


if __name__ == "__main__":
    main()
