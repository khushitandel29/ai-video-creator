from fastapi import FastAPI, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from typing import Optional, Dict
import os
import uuid
import traceback

from services.script_generator import generate_video_script
from services.voice_generator import generate_voiceover
from services.video_generator import fetch_stock_video, combine_audio_video
from services.thumbnail_generator import generate_thumbnail
from services.music_generator import get_background_music
from services.youtube_uploader import upload_to_youtube
from services.avatar_generator import generate_talking_avatar

app = FastAPI(
    title="AI Video Creator API",
    description="Advanced Backend API for AI-based Content + Video Creator",
    version="2.5.0"
)

jobs: Dict[str, dict] = {}

assets_dir = os.path.join(os.path.dirname(__file__), "generated_assets")
os.makedirs(assets_dir, exist_ok=True)
app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class TopicRequest(BaseModel):
    topic: str
    aspect_ratio: Optional[str] = "portrait"
    voice_provider: Optional[str] = "gtts"
    personality: Optional[str] = "narrator"
    language: Optional[str] = "English"
    brand_name: Optional[str] = "AI Video Magic"
    script_data: Optional[dict] = None # For Interactive Editor
    use_avatar: Optional[bool] = False # For Talking Avatar
    use_cartoon: Optional[bool] = False # For Free Cartoon Mode
    style_preset: Optional[str] = "Disney" # For Cartoon Style

def process_video_task(job_id: str, topic: str, aspect_ratio: str, voice_provider: str, personality: str, language: str, brand_name: str, script_data: Optional[dict], use_avatar: bool, use_cartoon: bool, style_preset: str):
    try:
        # 1. Script (Use provided or generate new)
        if script_data:
            jobs[job_id] = {"status": "processing", "message": "Using your edited script..."}
        else:
            jobs[job_id] = {"status": "processing", "message": f"Thinking in {language}..."}
            script_data = generate_video_script(topic, language=language)
            
        mood = script_data.get("mood", "educational")
        
        # Fix: If mood is a list, take the first element
        if isinstance(mood, list) and len(mood) > 0:
            mood = mood[0]
        elif isinstance(mood, list):
            mood = "educational"
            
        full_text = f"{script_data.get('hook', '')} {script_data.get('body', '')} {script_data.get('cta', '')}"
        
        # 2. Voice
        jobs[job_id]["message"] = f"Generating {language} voiceover ({personality})..."
        audio_path = generate_voiceover(full_text, f"voice_{job_id}.mp3", provider=voice_provider, personality=personality, language=language)
        
        # 3. Talking Avatar (If requested)
        avatar_url = None
        if use_avatar:
            jobs[job_id]["message"] = "Generating Talking AI Avatar (this may take longer)..."
            avatar_url = generate_talking_avatar(full_text)
            
        # 4. Music
        jobs[job_id]["message"] = f"Choosing {mood} music score..."
        music_path = get_background_music(mood=mood)
        
        # 5. Thumbnail
        jobs[job_id]["message"] = "Generating localized thumbnail..."
        thumb_name = f"thumb_{job_id}.png"
        generate_thumbnail(script_data.get("title", topic), thumb_name)
        
        # 6. Video with Progress Bar & Watermark
        jobs[job_id]["message"] = "Baking video with viral progress bar & watermark..."
        orientation = "portrait" if aspect_ratio == "portrait" else "landscape"
        
        combine_audio_video(
            audio_path=audio_path, 
            script_segments=[script_data.get('hook',''), script_data.get('body',''), script_data.get('cta','')], 
            visual_queries=script_data.get('visual_queries', {}),
            orientation=orientation,
            output_filename=f"video_{job_id}.mp4",
            music_path=music_path,
            brand_name=brand_name,
            use_cartoon=use_cartoon,
            style_preset=style_preset
        )
        
        base_url = "http://127.0.0.1:8000/assets"
        jobs[job_id] = {
            "status": "completed",
            "message": "Global Project Ready!",
            "result": {
                "job_id": job_id,
                "language": language,
                "script": script_data,
                "video_url": f"{base_url}/video_{job_id}.mp4",
                "thumbnail_url": f"{base_url}/{thumb_name}",
                "avatar_url": avatar_url,
                "local_path": os.path.join(assets_dir, f"video_{job_id}.mp4"),
                "seo": {
                    "title": script_data.get("title", topic),
                    "description": script_data.get("description", ""),
                    "tags": script_data.get("tags", [])
                }
            }
        }
    except Exception as e:
        print(traceback.format_exc())
        jobs[job_id] = {"status": "failed", "message": str(e)}

@app.post("/api/plan")
def plan_video(request: TopicRequest):
    """Generates only the script and visual queries for the user to edit."""
    try:
        script_data = generate_video_script(request.topic, language=request.language)
        return {"status": "success", "script_data": script_data}
    except Exception as e:
        return {"status": "error", "message": str(e)}

@app.post("/api/generate")
def start(request: TopicRequest, background_tasks: BackgroundTasks):
    job_id = str(uuid.uuid4())[:8]
    jobs[job_id] = {"status": "queued", "message": "Starting Global Engine..."}
    background_tasks.add_task(
        process_video_task, 
        job_id, 
        request.topic, 
        request.aspect_ratio, 
        request.voice_provider, 
        request.personality, 
        request.language, 
        request.brand_name,
        request.script_data,
        request.use_avatar,
        request.use_cartoon,
        request.style_preset
    )
    return {"status": "queued", "job_id": job_id}

@app.get("/api/status/{job_id}")
def status(job_id: str): return jobs.get(job_id, {"status": "error"})

@app.post("/api/publish")
def publish(request: dict, background_tasks: BackgroundTasks):
    job = jobs.get(request.get("job_id"))
    if not job: return {"status": "error"}
    res = job["result"]
    background_tasks.add_task(upload_to_youtube, res["local_path"], res["seo"]["title"], res["seo"]["description"], res["seo"]["tags"])
    return {"status": "ok", "message": "Publishing to YouTube..."}

@app.post("/api/prompt-to-video")
def prompt_to_video(request: dict):
    prompt = request.get("prompt")
    if not prompt:
        return {"status": "error", "message": "Prompt is required"}
    try:
        from services.video_generator import fetch_stock_video
        import os
        video_path = fetch_stock_video(prompt, orientation="landscape")
        if video_path:
            v_name = os.path.basename(video_path)
            base_url = "http://127.0.0.1:8000/assets"
            # The file is saved in generated_assets/clips/
            return {"status": "success", "video_url": f"{base_url}/clips/{v_name}"}
        else:
            return {"status": "error", "message": "No video found for this prompt"}
    except Exception as e:
        return {"status": "error", "message": str(e)}

@app.post("/api/generate-avatar")
def generate_avatar(request: dict):
    script_text = request.get("script_text")
    image_url = request.get("image_url")
    if not script_text:
        return {"status": "error", "message": "Script text is required"}
    try:
        from dotenv import load_dotenv
        import os
        # Force reload .env to get the new key
        load_dotenv(os.path.join(os.path.dirname(__file__), ".env"), override=True)
        
        import services.avatar_generator
        services.avatar_generator.DID_API_KEY = os.getenv("DID_API_KEY")
        
        avatar_url = services.avatar_generator.generate_talking_avatar(script_text, image_url)
        if avatar_url:
            return {"status": "success", "avatar_url": avatar_url}
        else:
            return {"status": "error", "message": "Failed to generate avatar. Check if D-ID API key is valid."}
    except Exception as e:
        return {"status": "error", "message": str(e)}
