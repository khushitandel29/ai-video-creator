import os
import requests
from moviepy import VideoFileClip, AudioFileClip, TextClip, CompositeVideoClip, ColorClip, ImageClip, concatenate_videoclips, vfx, afx
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np
import random
from dotenv import load_dotenv
from services.cartoon_generator import generate_cartoon_image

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

def apply_ken_burns(clip, duration):
    return clip.with_effects([vfx.Resize(lambda t: 1.0 + 0.1 * (t / duration))])

def combine_audio_video(audio_path: str, script_segments: list, visual_queries: dict, orientation: str = "portrait", output_filename: str = "final.mp4", music_path: str = None, brand_name: str = "AI Video Magic", use_cartoon: bool = False, style_preset: str = "Disney") -> str:
    output_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "generated_assets")
    output_path = os.path.join(output_dir, output_filename)
    audio_clip = AudioFileClip(audio_path)
    final_dur = audio_clip.duration
    target_size = (720, 1280) if orientation == "portrait" else (1280, 720)
    
    all_clips = []
    durations = {"hook": final_dur * 0.20, "body": final_dur * 0.65, "cta": final_dur * 0.15}
    
    def prep(p, d):
        if p.endswith('.png') or p.endswith('.jpg'):
            clip = ImageClip(p).with_duration(d+0.5)
        else:
            clip = VideoFileClip(p)
            if clip.duration < d + 0.5:
                n_loops = int(np.ceil((d + 0.5) / clip.duration))
                clip = concatenate_videoclips([clip] * n_loops)
            clip = clip.subclipped(0, d+0.5)
            
        clip = clip.resized(target_size).with_duration(d+0.5)
        clip = apply_ken_burns(clip, d+0.5)
        return clip.with_effects([vfx.CrossFadeIn(0.5)])

    if use_cartoon:
        # 1. Use the ACTUAL script text for the Hook to get exact matching visuals!
        c = generate_cartoon_image(script_segments[0], "hook.png", style_preset=style_preset)
        if not c:
            c = fetch_stock_video(visual_queries.get('hook', 'cinematic'), orientation)
    else:
        c = fetch_stock_video(visual_queries.get('hook', 'cinematic'), orientation)
    if c: all_clips.append(prep(c, durations['hook']))
    
    body_qs = visual_queries.get('body', ['lifestyle'])
    
    if use_cartoon:
        # 2. Split the body text into sentences so each clip matches the spoken words!
        body_text = script_segments[1]
        sentences = [s.strip() for s in body_text.split('.') if len(s.strip()) > 10]
        if not sentences: sentences = body_qs # Fallback if splitting fails
        
        s_dur = durations['body']/len(sentences)
        for i, sent in enumerate(sentences):
            c = generate_cartoon_image(sent, f"body_{i}.png", style_preset=style_preset)
            if not c: # Fallback to stock
                c = fetch_stock_video(sentences[i] if i < len(sentences) else "nature", orientation)
            if c: all_clips.append(prep(c, s_dur))
    else:
        s_dur = durations['body']/len(body_qs)
        for q in body_qs:
            c = fetch_stock_video(q, orientation) or fetch_stock_video("nature", orientation)
            if c: all_clips.append(prep(c, s_dur))
            
    if use_cartoon:
        # 3. Use the ACTUAL CTA text!
        c = generate_cartoon_image(script_segments[2], "cta.png", style_preset=style_preset)
        if not c:
            c = fetch_stock_video(visual_queries.get('cta', 'celebration'), orientation)
    else:
        c = fetch_stock_video(visual_queries.get('cta', 'celebration'), orientation)
    if c: all_clips.append(prep(c, durations['cta']))

    video_concat = concatenate_videoclips(all_clips, method="compose", padding=-0.5).with_duration(final_dur)
    
    # Subtitles removed as requested
            
    bar = ColorClip(size=(1, 10), color=(139, 92, 246)).with_duration(final_dur)
    bar = bar.with_effects([vfx.Resize(lambda t: (int(1 + (target_size[0]-1)*(t/final_dur)), 10))])
    bar = bar.with_position(("left", "bottom"))
    
    # Render ONLY video and progress bar (NO TEXT)
    final_video = CompositeVideoClip([video_concat, bar])
    
    if music_path and os.path.exists(music_path):
        from moviepy import CompositeAudioClip
        music = AudioFileClip(music_path).with_duration(final_dur).with_volume_scaled(0.12)
        final_video = final_video.with_audio(CompositeAudioClip([audio_clip, music]))
    else:
        final_video = final_video.with_audio(audio_clip)
    
    final_video.write_videofile(output_path, codec="libx264", audio_codec="aac", fps=24, preset="ultrafast", logger=None)
    audio_clip.close(); final_video.close()
    return output_path
