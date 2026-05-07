import os
import requests
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from io import BytesIO
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env"), override=True)
PEXELS_API_KEY = os.getenv("PEXELS_API_KEY")

def generate_thumbnail(topic: str, output_filename: str = "thumbnail.png") -> str:
    output_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "generated_assets")
    os.makedirs(output_dir, exist_ok=True)
    output_path = os.path.join(output_dir, output_filename)
    
    width, height = 1280, 720
    
    # Advanced: Fetch a background image from Pexels
    bg_image = None
    if PEXELS_API_KEY:
        try:
            url = f"https://api.pexels.com/v1/search?query={topic}&per_page=1"
            headers = {"Authorization": PEXELS_API_KEY}
            res = requests.get(url, headers=headers).json()
            if res.get('photos'):
                photo_url = res['photos'][0]['src']['landscape']
                photo_res = requests.get(photo_url)
                bg_image = Image.open(BytesIO(photo_res.content)).resize((width, height))
                # Apply a slight blur and darken to make text readable
                bg_image = bg_image.filter(ImageFilter.GaussianBlur(radius=2))
                overlay = Image.new('RGBA', (width, height), (0, 0, 0, 100))
                bg_image.paste(overlay, (0,0), overlay)
        except:
            pass

    if not bg_image:
        bg_image = Image.new('RGB', (width, height), color=(20, 20, 30))
        draw = ImageDraw.Draw(bg_image)
        for i in range(height):
            draw.line([(0, i), (width, i)], fill=(20 + i//20, 20, 50))

    draw = ImageDraw.Draw(bg_image)
    try:
        font_path = "C:\\Windows\\Fonts\\arialbd.ttf"
        if not os.path.exists(font_path): font_path = "arial.ttf"
        font_main = ImageFont.truetype(font_path, 100)
    except:
        font_main = ImageFont.load_default()

    # Center text
    words = topic.upper().split()
    lines = []
    curr = []
    for w in words:
        if len(" ".join(curr + [w])) < 12: curr.append(w)
        else: lines.append(" ".join(curr)); curr = [w]
    lines.append(" ".join(curr))

    y_text = (height - (len(lines) * 110)) / 2
    for line in lines:
        try:
            bbox = draw.textbbox((0, 0), line, font=font_main)
            tw = bbox[2] - bbox[0]
        except:
            tw = draw.textsize(line, font=font_main)[0]
        
        # Text Glow/Shadow
        draw.text(((width - tw) / 2 + 5, y_text + 5), line, font=font_main, fill=(139, 92, 246))
        draw.text(((width - tw) / 2, y_text), line, font=font_main, fill=(255, 255, 255))
        y_text += 110

    bg_image.save(output_path)
    return output_path
