"""Renders the "Hour by hour" clock as a vertical 9:16 video (1080x1920 MP4) for Reels, TikTok or Stories.

Usage (from the repository root):
    python3 scripts/video_reloj.py                       # English, everyone aged 10 and over, 30 s
    python3 scripts/video_reloj.py --lang es --age 16-24 --seconds 25 --dark

Needs Playwright (with its Chromium) and ffmpeg. The page is opened in video mode (?video), which shows only
the clock inside the safe area of the frame; every frame is drawn with BG.clockFrame(t) and captured, so the
motion is smooth whatever the speed of the machine. Output goes to video/ (not tracked by git).
"""
import argparse, functools, http.server, os, shutil, subprocess, sys, tempfile, threading
from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument('--lang', choices=['en', 'es'], default='en')
ap.add_argument('--age', default='All ages', choices=['All ages', '10-15', '16-24', '25-44', '45-64', '65 and over'])
ap.add_argument('--sex', default='All', choices=['All', 'Women', 'Men'])
ap.add_argument('--seconds', type=float, default=26, help='time for the 24 hours, without the pauses (default 26)')
ap.add_argument('--hold-start', type=float, default=1.0, help='pause on 04:00 before the clock starts')
ap.add_argument('--hold-end', type=float, default=3.0, help='pause on the last frame')
ap.add_argument('--fps', type=int, default=30)
ap.add_argument('--dark', action='store_true', help='dark theme')
ap.add_argument('--out', help='output file (default: video/clock_<lang>_<age>_<sex>[_dark].mp4)')
a = ap.parse_args()

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
slug = lambda x: x.lower().replace(' and over', 'plus').replace(' ', '-')
out = a.out or os.path.join(root, 'video', f'clock_{a.lang}_{slug(a.age)}_{slug(a.sex)}{"_dark" if a.dark else ""}.mp4')
os.makedirs(os.path.dirname(out), exist_ok=True)

# Serve the site locally on a free port.
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root)
handler.log_message = lambda *args: None
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
q = f'video&age={a.age.replace(" ", "%20")}&sex={a.sex}'
url = f'http://127.0.0.1:{server.server_port}/{"es/" if a.lang == "es" else ""}?{q}#clock'

# 432x768 CSS pixels at 2.5x = 1080x1920, so text is large enough on a phone.
frames = tempfile.mkdtemp(prefix='clock_frames_')
n_start, n_move, n_end = round(a.hold_start * a.fps), round(a.seconds * a.fps), round(a.hold_end * a.fps)
try:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={'width': 432, 'height': 768}, device_scale_factor=2.5, color_scheme='dark' if a.dark else 'light')
        page.goto(url)
        page.wait_for_function('''() => window.BG && BG.videoReady && document.fonts.status === 'loaded'
            && document.querySelector('[data-draw="clock-stream"]')._update''', timeout=30000)
        page.wait_for_timeout(300)
        k = 0
        for i in range(n_start + n_move + n_end):
            t = 1 + 143.99 * min(1, max(0, (i - n_start) / max(1, n_move - 1)))
            page.evaluate('t => BG.clockFrame(t)', t)
            page.screenshot(path=os.path.join(frames, f'{k:05d}.png'))
            k += 1
            if k % (5 * a.fps) == 0: print(f'  {k} / {n_start + n_move + n_end} frames', flush=True)
        browser.close()
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(a.fps), '-i', os.path.join(frames, '%05d.png'),
                    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], check=True)
    print('Written', out)
finally:
    shutil.rmtree(frames, ignore_errors=True)
    server.shutdown()
