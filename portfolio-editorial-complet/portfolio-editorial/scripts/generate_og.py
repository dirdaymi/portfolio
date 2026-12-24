"""Régénère les images de partage et les icônes à partir du portrait local."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
FONTS = Path("C:/Windows/Fonts")


def font(size: int, bold: bool = False, mono: bool = False):
    name = "consola.ttf" if mono else ("arialbd.ttf" if bold else "arial.ttf")
    return ImageFont.truetype(str(FONTS / name), size)


def cover(portrait: Image.Image, filename: str, eyebrow: str):
    image = Image.new("RGB", (1200, 630), "#f5f6f2")
    draw = ImageDraw.Draw(image)

    crop = portrait.convert("RGB")
    target_ratio = 400 / 630
    source_ratio = crop.width / crop.height
    if source_ratio > target_ratio:
        new_width = int(crop.height * target_ratio)
        left = (crop.width - new_width) // 2
        crop = crop.crop((left, 0, left + new_width, crop.height))
    else:
        new_height = int(crop.width / target_ratio)
        top = max(0, int((crop.height - new_height) * 0.28))
        crop = crop.crop((0, top, crop.width, top + new_height))
    crop = crop.resize((400, 630), Image.Resampling.LANCZOS)
    image.paste(crop, (800, 0))

    draw.rectangle((0, 0, 18, 630), fill="#e4bd00")
    draw.rounded_rectangle((66, 54, 132, 120), radius=12, fill="#111a18")
    draw.text((83, 71), "AM", font=font(23, True, True), fill="#e4bd00")
    draw.text((155, 75), "PORTFOLIO", font=font(18, False, True), fill="#1f6a55")

    draw.text((66, 164), eyebrow, font=font(17, False, True), fill="#1f6a55")
    draw.text((62, 210), "ABDEL-HAMID", font=font(55, True), fill="#111a18")
    draw.text((62, 273), "MAHAMAT LOUKI", font=font(55, True), fill="#111a18")
    draw.text((66, 355), "CYBERSÉCURITÉ", font=font(29, True), fill="#1f6a55")
    draw.text((66, 404), "Infrastructures · Intégration · Cloud", font=font(24), fill="#5d6863")

    draw.rounded_rectangle((66, 480, 575, 536), radius=28, fill="#e2f0e9")
    draw.text((91, 495), "STAGE PFE · 6 MOIS · 2027", font=font(18, True, True), fill="#175340")
    draw.text((66, 577), "amlouki.me", font=font(17, False, True), fill="#5d6863")
    image.save(ASSETS / filename, quality=93, optimize=True)


def icon(size: int, filename: str):
    image = Image.new("RGB", (size, size), "#e4bd00")
    draw = ImageDraw.Draw(image)
    margin = int(size * 0.09)
    draw.rounded_rectangle((margin, margin, size - margin, size - margin), radius=int(size * 0.13), fill="#111a18")
    label = "AM"
    f = font(int(size * 0.28), True, True)
    box = draw.textbbox((0, 0), label, font=f)
    x = (size - (box[2] - box[0])) / 2
    y = (size - (box[3] - box[1])) / 2 - box[1]
    draw.text((x, y), label, font=f, fill="#e4bd00")
    image.save(ASSETS / filename, optimize=True)


if __name__ == "__main__":
    portrait = Image.open(ASSETS / "images" / "portrait.png")
    cover(portrait, "og-accueil.jpg", "ÉLÈVE INGÉNIEUR · 5E ANNÉE")
    cover(portrait, "og-defaut.jpg", "PORTFOLIO · CYBERSÉCURITÉ")
    icon(96, "icons/icon-96.png")
    icon(192, "icons/icon-192.png")
    icon(512, "icons/icon-512.png")
    icon(180, "apple-touch-icon.png")
    print("Images Open Graph et icônes générées.")
