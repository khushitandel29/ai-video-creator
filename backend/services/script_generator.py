import os
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env"), override=True)
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)

def generate_video_script(topic: str, language: str = "English") -> dict:
    if not GEMINI_API_KEY:
        raise ValueError("Gemini API Key is missing")
        
    print(f">> [1/5] Generating {language} Script for: {topic}...")
    model = genai.GenerativeModel('gemini-flash-latest')
    
    prompt = f"""
    Write a highly engaging, fast-paced script for a video about '{topic}'.
    The script MUST be written in {language}.
    
    Output strictly as JSON:
    1. "hook": {language} text
    2. "body": {language} text
    3. "cta": {language} text
    4. "title": Catchy title in {language}
    5. "description": SEO description in {language}
    6. "tags": 5 tags in {language}
    7. "visual_queries": {{ "hook": "keyword in English", "body": ["keyword in English"], "cta": "keyword in English" }}
    8. "mood": ["motivational", "suspenseful", "educational", "energetic", "calm"]
    """
    
    response = model.generate_content(prompt)
    import json
    text = response.text
    if "```json" in text: text = text.split("```json")[1].split("```")[0].strip()
    elif "```" in text: text = text.split("```")[1].split("```")[0].strip()
        
    try:
        return json.loads(text)
    except:
        return {"hook": "Hello", "body": "Content", "cta": "Sub", "mood": "educational", "visual_queries": {"hook": "nature", "body": ["tech"], "cta": "subscribe"}}
