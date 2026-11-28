"""Rebuild the tab icon from the original transparent 009 car mark with Pillow."""

from pathlib import Path
from PIL import Image, ImageFilter

public = Path(__file__).resolve().parents[1] / "public"
with Image.open(public / "logo-light.png") as logo:
    mask = logo.convert("RGBA").getchannel("A")
    mask = mask.crop(mask.getbbox())

frames = []
for size in (16, 32, 48):
    # The fine roof line otherwise disappears in a 16px tab. Preserve its shape.
    ink = mask.filter(ImageFilter.MaxFilter(5 if size == 16 else 3))
    width = size if size == 16 else size - 2
    height = round(width * ink.height / ink.width)
    ink = ink.resize((width, height), Image.Resampling.LANCZOS)
    frame = Image.new("RGBA", (size, size), "#101d35")
    frame.paste("white", ((size - width) // 2, (size - height) // 2,
                          (size + width) // 2, (size - height) // 2 + height), ink)
    frames.append(frame)

frames[-1].save(public / "favicon.ico", sizes=[image.size for image in frames],
                append_images=frames[:-1], bitmap_format="bmp")
