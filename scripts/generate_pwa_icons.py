"""Generate crisp anti-aliased PWA PNG icons matching public/icon.svg."""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"


def qbezier(p0, p1, p2, steps=64):
    pts = []
    for i in range(steps + 1):
        t = i / steps
        mt = 1.0 - t
        x = mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0]
        y = mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1]
        pts.append((x, y))
    return pts


def render_icon(size: int, *, full_bleed: bool = False, emblem_scale: float = 1.0) -> Image.Image:
    ss = 4
    S = size * ss
    img = Image.new("RGBA", (S, S), (247, 248, 252, 255) if full_bleed else (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    if not full_bleed:
        radius = int(round(S * (28 / 128)))
        draw.rounded_rectangle([(0, 0), (S - 1, S - 1)], radius=radius, fill=(247, 248, 252, 255))

    # Map icon.svg local 40x40 emblem coordinates into SxS canvas
    # Original: translate(18, 18) scale(2.3) inside 128x128 -> center at (64, 64)
    base_scale = (S / 128.0) * 2.3 * emblem_scale
    cx = S / 2.0
    cy = S / 2.0

    def tx(x, y):
        # Local emblem center is (20, 20)
        return (cx + (x - 20.0) * base_scale, cy + (y - 20.0) * base_scale)

    # Left page: M2 6 Q12 6 19 13 V37 Q12 30 2 30 Z
    left_poly = (
        qbezier((2, 6), (12, 6), (19, 13))
        + qbezier((19, 37), (12, 30), (2, 30))
    )
    draw.polygon([tx(x, y) for x, y in left_poly], fill=(81, 78, 214, 255))

    # Right page: M38 6 Q28 6 21 13 V37 Q28 30 38 30 Z
    right_poly = (
        qbezier((38, 6), (28, 6), (21, 13))
        + qbezier((21, 37), (28, 30), (38, 30))
    )
    draw.polygon([tx(x, y) for x, y in right_poly], fill=(135, 129, 244, 255))

    # Bookmark ribbon: M21 17 L32 11 V28 L26.5 26 L21 33 Z
    ribbon = [(21, 17), (32, 11), (32, 28), (26.5, 26), (21, 33)]
    draw.polygon([tx(x, y) for x, y in ribbon], fill=(67, 61, 193, 255))

    # Orange sun/spark circle: cx=20, cy=6, r=4.3
    ccx, ccy = tx(20, 6)
    cr = 4.3 * base_scale
    draw.ellipse([(ccx - cr, ccy - cr), (ccx + cr, ccy + cr)], fill=(255, 153, 95, 255))

    out = img.resize((size, size), Image.Resampling.LANCZOS)
    if full_bleed:
        bg = Image.new("RGB", (size, size), (247, 248, 252))
        bg.paste(out, mask=out.split()[3])
        return bg
    return out


def main():
    targets = [
        ("icon-192.png", 192, False, 1.0),
        ("icon-512.png", 512, False, 1.0),
        ("icon-maskable-512.png", 512, True, 0.78),
        ("apple-touch-icon.png", 180, True, 0.92),
    ]
    for name, size, full_bleed, scale in targets:
        im = render_icon(size, full_bleed=full_bleed, emblem_scale=scale)
        path = PUBLIC / name
        im.save(path, format="PNG", optimize=True)
        print(f"Generated {path.relative_to(ROOT)} ({size}x{size}, {path.stat().st_size} bytes)")

    # Tauri v2 desktop icons (Windows .ico + macOS/Linux PNGs)
    tauri_icons = ROOT / "src-tauri" / "icons"
    tauri_icons.mkdir(parents=True, exist_ok=True)
    tauri_pngs = [
        ("32x32.png", 32),
        ("128x128.png", 128),
        ("128x128@2x.png", 256),
        ("icon.png", 512),
    ]
    for name, size in tauri_pngs:
        im = render_icon(size, full_bleed=False, emblem_scale=1.0)
        path = tauri_icons / name
        im.save(path, format="PNG", optimize=True)
        print(f"Generated {path.relative_to(ROOT)} ({size}x{size}, {path.stat().st_size} bytes)")

    ico_base = render_icon(256, full_bleed=False, emblem_scale=1.0)
    ico_path = tauri_icons / "icon.ico"
    ico_base.save(
        ico_path,
        format="ICO",
        sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)],
    )
    print(f"Generated {ico_path.relative_to(ROOT)} ({ico_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
