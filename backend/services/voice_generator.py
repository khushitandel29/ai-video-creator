import os
import requests
from gtts import gTTS
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env"), override=True)
ELEVENLABS_API_KEY = os.getenv("ELEVENLABS_API_KEY")

VOICE_PERSONALITIES = {
    "narrator": "21m00Tcm4lP38O2sqfC6", "hype": "pNInz6obpgDQGcFmaJgB",
    "deep": "VR6AewrXVreHct0m9W6v", "news": "MF3mGyEYCl7XYW7Lec9M"
}

# Map human language names to gTTS codes
LANG_CODES = {
    "English": "en", "Hindi": "hi", "Spanish": "es", "French": "fr", "German": "de"
}

def generate_voiceover(script_text: str, output_filename: str = "voiceover.mp3", provider: str = "gtts", personality: str = "narrator", language: str = "English") -> str:
    output_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "generated_assets")
    os.makedirs(output_dir, exist_ok=True)
    output_path = os.path.join(output_dir, output_filename)
    
    lang_code = LANG_CODES.get(language, "en")

    if provider == "elevenlabs" and ELEVENLABS_API_KEY:
        print(f"(v) [2/5] Generating {language} Premium Voiceover...")
        voice_id = VOICE_PERSONALITIES.get(personality, VOICE_PERSONALITIES["narrator"])
        url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}"
        headers = {"Accept": "audio/mpeg", "Content-Type": "application/json", "xi-api-key": ELEVENLABS_API_KEY}
        
        # Use multilingual model for ElevenLabs
        data = {
            "text": script_text,
            "model_id": "eleven_multilingual_v2",
            "voice_settings": {"stability": 0.5, "similarity_boost": 0.75}
        }
        try:
            res = requests.post(url, json=data, headers=headers)
            if res.status_code == 200:
                with open(output_path, 'wb') as f: f.write(res.content)
                return output_path
        except: pass

    # gTTS Fallback
    print(f"(v) [2/5] Generating {language} Standard Voiceover...")
    tts = gTTS(text=script_text, lang=lang_code, slow=False)
    tts.save(output_path)
    return output_path
