#!/usr/bin/env python3
import os
import struct
import zlib
import math

def write_png(path, width, height, rgba_bytes):
    def chunk(tag, data):
        return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)

    raw = bytearray()
    stride = width * 4
    for y in range(height):
        raw.append(0)
        raw.extend(rgba_bytes[y * stride:(y + 1) * stride])

    ihdr = struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0)
    idat = zlib.compress(bytes(raw), 9)
    png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', ihdr) + chunk(b'IDAT', idat) + chunk(b'IEND', b'')
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'wb') as f:
        f.write(png)

def write_ico_from_png(ico_path, png_bytes_list):
    # Modern Windows Vista+ & Electron ICO format embeds PNG payloads directly
    count = len(png_bytes_list)
    header = struct.pack('<HHH', 0, 1, count)
    offset = 6 + 16 * count
    entries = bytearray()
    payloads = bytearray()
    for size, png_data in png_bytes_list:
        w = 0 if size >= 256 else size
        h = 0 if size >= 256 else size
        entries.extend(struct.pack('<BBBBHHII', w, h, 0, 0, 1, 32, len(png_data), offset))
        payloads.extend(png_data)
        offset += len(png_data)
    os.makedirs(os.path.dirname(ico_path), exist_ok=True)
    with open(ico_path, 'wb') as f:
        f.write(header + bytes(entries) + bytes(payloads))

def sd_rounded_rect(px, py, cx, cy, hw, hh, r):
    qx = abs(px - cx) - (hw - r)
    qy = abs(py - cy) - (hh - r)
    return math.hypot(max(qx, 0.0), max(qy, 0.0)) + min(max(qx, qy), 0.0) - r

def dist_segment(px, py, x1, y1, x2, y2):
    vx, vy = x2 - x1, y2 - y1
    wx, wy = px - x1, py - y1
    c1 = vx * wx + vy * wy
    if c1 <= 0:
        return math.hypot(px - x1, py - y1)
    c2 = vx * vx + vy * vy
    if c2 <= c1:
        return math.hypot(px - x2, py - y2)
    b = c1 / c2
    return math.hypot(px - (x1 + b * vx), py - (y1 + b * vy))

def blend(bg, fg, alpha):
    a = max(0.0, min(1.0, alpha))
    return (
        bg[0] * (1 - a) + fg[0] * a,
        bg[1] * (1 - a) + fg[1] * a,
        bg[2] * (1 - a) + fg[2] * a,
        min(255.0, bg[3] + fg[3] * a * (1 - bg[3] / 255.0) if bg[3] < 255 else 255.0),
    )

def sample_pixel(u, v, maskable=False):
    # u, v normalized [0, 512]
    teal = (15.0, 118.0, 110.0, 255.0)
    teal_light = (20.0, 184.0, 166.0, 255.0)
    teal_tint = (56.0, 162.0, 152.0, 255.0)
    offwhite = (248.0, 250.0, 252.0, 255.0)
    slate = (203.0, 213.0, 225.0, 255.0)

    if maskable:
        # Full-bleed solid background; shrink artwork into central 70% safe zone (15% padding)
        col = teal
        u = (u - 256.0) / 0.72 + 256.0
        v = (v - 256.0) / 0.72 + 256.0
    else:
        d_bg = sd_rounded_rect(u, v, 256.0, 256.0, 256.0, 256.0, 112.0)
        bg_alpha = max(0.0, min(1.0, 0.5 - d_bg))
        if bg_alpha <= 0.0:
            return (0, 0, 0, 0)
        col = (teal[0], teal[1], teal[2], 255.0 * bg_alpha)

    # Top ledger tab
    d_tab = sd_rounded_rect(u, v, 256.0, 166.0, 108.0, 34.0, 24.0)
    if d_tab < 1.5:
        a = max(0.0, min(1.0, 0.5 - d_tab))
        col = blend(col, teal_tint, a)

    # White ledger card
    d_card = sd_rounded_rect(u, v, 256.0, 278.0, 124.0, 102.0, 28.0)
    if d_card < 1.5:
        a = max(0.0, min(1.0, 0.5 - d_card))
        col = blend(col, offwhite, a)

    # Header bar inside card
    d_bar1 = sd_rounded_rect(u, v, 216.0, 229.0, 48.0, 9.0, 9.0)
    if d_bar1 < 1.5:
        col = blend(col, teal, max(0.0, min(1.0, 0.5 - d_bar1)))

    # Ledger rows
    d_bar2 = sd_rounded_rect(u, v, 256.0, 263.0, 88.0, 7.0, 7.0)
    if d_bar2 < 1.5:
        col = blend(col, slate, max(0.0, min(1.0, 0.5 - d_bar2)))

    d_bar3 = sd_rounded_rect(u, v, 236.0, 293.0, 68.0, 7.0, 7.0)
    if d_bar3 < 1.5:
        col = blend(col, slate, max(0.0, min(1.0, 0.5 - d_bar3)))

    # Growth trend line
    d_line = min(
        dist_segment(u, v, 168.0, 338.0, 218.0, 312.0),
        dist_segment(u, v, 218.0, 312.0, 256.0, 330.0),
        dist_segment(u, v, 256.0, 330.0, 334.0, 280.0),
    ) - 7.0
    if d_line < 1.5:
        col = blend(col, teal, max(0.0, min(1.0, 0.5 - d_line)))

    # Endpoint dot
    d_dot = math.hypot(u - 334.0, v - 280.0) - 13.0
    if d_dot < 1.5:
        col = blend(col, teal_light, max(0.0, min(1.0, 0.5 - d_dot)))

    return (int(round(col[0])), int(round(col[1])), int(round(col[2])), int(round(col[3])))

def render_icon(size, maskable=False):
    buf = bytearray(size * size * 4)
    scale = 512.0 / size
    idx = 0
    for y in range(size):
        v = (y + 0.5) * scale
        for x in range(size):
            u = (x + 0.5) * scale
            r, g, b, a = sample_pixel(u, v, maskable=maskable)
            buf[idx] = r
            buf[idx + 1] = g
            buf[idx + 2] = b
            buf[idx + 3] = a
            idx += 4
    return bytes(buf)

def main():
    os.makedirs('public', exist_ok=True)
    os.makedirs('desktop/build', exist_ok=True)

    for size, path, maskable in [
        (192, 'public/pwa-192x192.png', False),
        (512, 'public/pwa-512x512.png', False),
        (512, 'public/pwa-maskable-512x512.png', True),
        (180, 'public/apple-touch-icon.png', True),
        (512, 'desktop/build/icon.png', False),
    ]:
        print(f'Rendering {path} ({size}x{size})...')
        write_png(path, size, size, render_icon(size, maskable=maskable))

    # Generate ICO files (64x64 and 256x256 embedded PNGs)
    tmp_64 = 'public/.tmp_64.png'
    tmp_256 = 'public/.tmp_256.png'
    write_png(tmp_64, 64, 64, render_icon(64, maskable=False))
    write_png(tmp_256, 256, 256, render_icon(256, maskable=False))
    with open(tmp_64, 'rb') as f:
        p64 = f.read()
    with open(tmp_256, 'rb') as f:
        p256 = f.read()
    write_ico_from_png('public/favicon.ico', [(64, p64)])
    write_ico_from_png('desktop/build/icon.ico', [(64, p64), (256, p256)])
    os.remove(tmp_64)
    os.remove(tmp_256)
    print('All icons generated successfully.')

if __name__ == '__main__':
    main()
