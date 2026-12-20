from PIL import Image
from pathlib import Path

source = Path(r"C:\Users\shara\AppData\Roaming\Code\agentSessionData\d2af1db7-a82d-4833-99c3-67dc69610043\attachments\5be73ac8-2d6a-48ee-8698-185ac8f62b23\Pasted Image.png")
out_dir = Path(r"E:\Maxi therapist\public\assets\moods")
out_dir.mkdir(parents=True, exist_ok=True)

image = Image.open(source).convert("RGBA")
width, height = image.size

# The strip is evenly divided horizontally. The small overlap keeps decorative
# elements (sleep Zs and mood sparkles) inside their respective sprites.
boundaries = [0, round(width / 5), round(width * 2 / 5), round(width * 3 / 5), round(width * 4 / 5), width]

for index, (left, right) in enumerate(zip(boundaries, boundaries[1:]), start=1):
    sprite = image.crop((left, 0, right, height))
    rgba = sprite.convert("RGBA")
    pixels = rgba.load()
    for y in range(rgba.height):
        for x in range(rgba.width):
            r, g, b, a = pixels[x, y]
            chroma = max(r, g, b) - min(r, g, b)
            neutral_white = r >= 247 and g >= 247 and b >= 247 and chroma <= 7
            if neutral_white:
                pixels[x, y] = (r, g, b, 0)

    alpha = rgba.getchannel("A")
    bbox = alpha.getbbox()
    if not bbox:
        raise RuntimeError(f"No artwork detected in mood sprite {index}")

    margin = 6
    bbox = (
        max(0, bbox[0] - margin),
        max(0, bbox[1] - margin),
        min(rgba.width, bbox[2] + margin),
        min(rgba.height, bbox[3] + margin),
    )
    trimmed = rgba.crop(bbox)
    canvas = Image.new("RGBA", (160, 160), (0, 0, 0, 0))
    scale = min(148 / trimmed.width, 148 / trimmed.height)
    resized = trimmed.resize((max(1, round(trimmed.width * scale)), max(1, round(trimmed.height * scale))), Image.Resampling.LANCZOS)
    canvas.alpha_composite(resized, ((160 - resized.width) // 2, (160 - resized.height) // 2))
    canvas.save(out_dir / f"mood-{index}.png")

print("Created 5 mood assets in", out_dir)
