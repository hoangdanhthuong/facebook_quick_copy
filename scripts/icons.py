"""Generate the two original clipboard marks without external dependencies."""
import math
from pathlib import Path
import struct
import zlib


def rounded(x, y, left, top, right, bottom, radius):
    nearest_x = max(left + radius, min(right - radius, x))
    nearest_y = max(top + radius, min(bottom - radius, y))
    return math.hypot(x - nearest_x, y - nearest_y) <= radius


def distance(x, y, ax, ay, bx, by):
    projection = ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / (
        (bx - ax)**2 + (by - ay)**2
    )
    ratio = max(0, min(1, projection))
    return math.hypot(x - ax - ratio * (bx - ax), y - ay - ratio * (by - ay))


def sample(x, y, disabled):
    if not rounded(x, y, .035, .035, .965, .965, .2):
        return (0, 0, 0, 0)
    background = (91, 104, 124, 255) if disabled else (22, 91, 195, 255)
    white = (250, 252, 255, 255)
    if rounded(x, y, .36, .19, .64, .35, .06):
        return white
    if rounded(x, y, .25, .26, .75, .8, .08) and not rounded(x, y, .32, .33, .68, .73, .025):
        return white
    if disabled:
        mark = distance(x, y, .42, .55, .58, .55)
    else:
        mark = min(distance(x, y, .39, .545, .47, .62), distance(x, y, .47, .62, .62, .46))
    return white if mark < .034 else background


def chunk(name, data):
    return struct.pack(">I", len(data)) + name + data + struct.pack(">I", zlib.crc32(name + data))


for disabled in (False, True):
    for size in (16, 32, 48, 128):
        rows = bytearray()
        for y in range(size):
            rows.append(0)
            for x in range(size):
                pixels = [
                    sample((x + (i + .5) / 4) / size, (y + (j + .5) / 4) / size, disabled)
                    for j in range(4) for i in range(4)
                ]
                opaque = [pixel for pixel in pixels if pixel[3]]
                rgb = [round(sum(pixel[c] for pixel in opaque) / len(opaque)) for c in range(3)] if opaque else [0, 0, 0]
                rows.extend(rgb + [round(len(opaque) * 255 / 16)])
        path = Path("icons/disabled" if disabled else "icons") / f"icon-{size}.png"
        header = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
        path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(rows)) + chunk(b"IEND", b""))
