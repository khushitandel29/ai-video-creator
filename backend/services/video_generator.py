import os
import requests
from moviepy import VideoFileClip, AudioFileClip, TextClip, CompositeVideoClip, ColorClip, ImageClip, concatenate_videoclips, vfx, afx
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np
import random
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env"), override=True)
PEXELS_API_KEY = os.getenv("PEXELS_API_KEY")

def fetch_stock_video(query: str, orientation: str = "portrait") -> str:
    if not PEXELS_API_KEY: return None
    url = f"https://api.pexels.com/videos/search?query={query}&per_page=5&orientation={orientation}"
    headers = {"Authorization": PEXELS_API_KEY}
    try:
        res = requests.get(url, headers=headers).json()
        if not res.get('videos'): return None
        video_url = res['videos'][0]['video_files'][0]['link']
        output_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "generated_assets", "clips")
        os.makedirs(output_dir, exist_ok=True)
        import hashlib
        v_path = os.path.join(output_dir, f"clip_{hashlib.md5(video_url.encode()).hexdigest()[:8]}.mp4")
        if os.path.exists(v_path): return v_path
        with requests.get(video_url, stream=True) as r:
            with open(v_path, 'wb') as f:
                for chunk in r.iter_content(chunk_size=8192): f.write(chunk)
        return v_path
    except: return None

def create_subtitle_clip(text: str, duration: float, video_size: tuple) -> ImageClip:
    w, h = video_size
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    try:
        font_path = "C:\\Windows\\Fonts\\arialbd.ttf"
        if not os.path.exists(font_path): font_path = "arial.ttf"
        font = ImageFont.truetype(font_path, int(h * 0.06)) # Slightly larger
    except: font = ImageFont.load_default()
    
    words = text.split(); lines = []; curr = []
    for wd in words:
        if len(" ".join(curr + [wd])) < 20: curr.append(wd)
        else: lines.append(" ".join(curr)); curr = [wd]
    lines.append(" ".join(curr))
    text_draw = "\n".join(lines).upper() # Professional all-caps
    
    try:
        bbox = draw.multiline_textbbox((0, 0), text_draw, font=font, align="center")
        tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    except: tw, th = draw.multiline_textsize(text_draw, font=font)
    
    # Advanced Styling: Glow + Stroke
    pad = 30
    draw.multiline_text(((w-tw)/2+4, h*0.7+4), text_draw, font=font, fill=(0,0,0,150), align="center") # Shadow
    draw.multiline_text(((w-tw)/2, h*0.7), text_draw, font=font, fill=(255,255,0), align="center", stroke_width=4, stroke_fill=(0,0,0))
    
    clip = ImageClip(np.array(img)).with_duration(duration)
    # Add a subtle "Pop" animation
    return clip.with_effects([vfx.Resize(lambda t: 1.0 + 0.05 * np.sin(np.pi * t / duration))])

def apply_ken_burns(clip, duration):
    """Adds a smooth slow zoom effect."""
    return clip.with_effects([vfx.Resize(lambda t: 1.0 + 0.1 * (t / duration))])

def combine_audio_video(audio_path: str, script_segments: list, visual_queries: dict, orientation: str = "portrait", output_filename: str = "perfect.mp4", music_path: str = None, brand_name: str = "AI Video Magic") -> str:
    output_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "generated_assets")
    output_path = os.path.join(output_dir, output_filename)
    audio_clip = AudioFileClip(audio_path)
    final_dur = audio_clip.duration
    target_size = (720, 1280) if orientation == "portrait" else (1280, 720)
    
    print(f"[*] Crafting Perfect Cinematic Video...")
    all_clips = []
    durations = {"hook": final_dur * 0.20, "body": final_dur * 0.65, "cta": final_dur * 0.15}
    
    def prep(p, d):
        clip = VideoFileClip(p)
        if clip.duration < d + 0.5: clip = concatenate_videoclips([clip]*2)
        clip = clip.subclipped(0, d+0.5).resized(target_size).with_duration(d+0.5)
        clip = apply_ken_burns(clip, d+0.5) # The Magic Touch
        return clip.with_effects([vfx.CrossFadeIn(0.5)])

    # Scene Stitching
    c = fetch_stock_video(visual_queries.get('hook', 'cinematic'), orientation)
    if c: all_clips.append(prep(c, durations['hook']))
    
    body_qs = visual_queries.get('body', ['lifestyle'])
    s_dur = durations['body']/len(body_qs)
    for q in body_qs:
        c = fetch_stock_video(q, orientation) or fetch_stock_video("nature", orientation)
        if c: all_clips.append(prep(c, s_dur))
            
    c = fetch_stock_video(visual_queries.get('cta', 'celebration'), orientation)
    if c: all_clips.append(prep(c, durations['cta']))

    video_concat = concatenate_videoclips(all_clips, method="compose", padding=-0.5).with_duration(final_dur)
    
    # Overlays
    subtitles = []
    curr = 0
    for i, txt in enumerate(script_segments):
        if txt.strip():
            d = [durations['hook'], durations['body'], durations['cta']][i]
            subtitles.append(create_subtitle_clip(txt, d, target_size).with_start(curr))
            curr += d
            
    # Progress Bar
    bar = ColorClip(size=(1, 10), color=(139, 92, 246)).with_duration(final_dur)
    bar = bar.with_effects([vfx.Resize(lambda t: (int(1 + (target_size[0]-1)*(t/final_dur)), 10))])
    bar = bar.with_position(("left", "bottom"))
    
    final_video = CompositeVideoClip([video_concat] + subtitles + [bar])
    
    if music_path and os.path.exists(music_path):
        from moviepy import CompositeAudioClip
        music = AudioFileClip(music_path).with_duration(final_dur).with_effects([afx.AudioVolumize(0.12)])
        final_video = final_video.with_audio(CompositeAudioClip([audio_clip, music]))
    else:
        final_video = final_video.with_audio(audio_clip)
    
    final_video.write_videofile(output_path, codec="libx264", audio_codec="aac", fps=24, preset="ultrafast", logger=None)
    audio_clip.close(); final_video.close()
    return output_path
