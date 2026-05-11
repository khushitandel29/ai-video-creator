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
    
    # Fetch a background image from Pexels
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
                # Apply a slight blur to focus on text
                bg_image = bg_image.filter(ImageFilter.GaussianBlur(radius=3))
        except:
            pass

    if not bg_image:
        # Create a premium gradient background if Pexels fails
        bg_image = Image.new('RGB', (width, height), color=(20, 20, 30))
        draw = ImageDraw.Draw(bg_image)
        for i in range(height):
            draw.line([(0, i), (width, i)], fill=(20 + i//10, 10, 40))

    # Create a dark overlay to make text pop
    overlay = Image.new('RGBA', (width, height), (0, 0, 0, 120))
    bg_image.paste(overlay, (0, 0), overlay)

    draw = ImageDraw.Draw(bg_image)
    try:
        font_path = "C:\\Windows\\Fonts\\arialbd.ttf"
        if not os.path.exists(font_path): font_path = "arial.ttf"
        font_main = ImageFont.truetype(font_path, 90) # Big bold font
        font_badge = ImageFont.truetype(font_path, 40)
    except:
        font_main = ImageFont.load_default()
        font_badge = ImageFont.load_default()

    # Split text
    words = topic.upper().split()
    lines = []
    curr = []
    for w in words:
        if len(" ".join(curr + [w])) < 15: curr.append(w)
        else: lines.append(" ".join(curr)); curr = [w]
    lines.append(" ".join(curr))

    # Calculate total text height
    line_height = 100
    y_text = (height - (len(lines) * line_height)) / 2

    # Draw text with thick stroke (Viral style)
    for i, line in enumerate(lines):
        try:
            bbox = draw.textbbox((0, 0), line, font=font_main)
            tw = bbox[2] - bbox[0]
        except:
            tw = draw.textsize(line, font=font_main)[0]
        
        x_text = (width - tw) / 2
        
        # Thick black outline
        stroke_width = 8
        for offset_x in range(-stroke_width, stroke_width + 1):
            for offset_y in range(-stroke_width, stroke_width + 1):
                draw.text((x_text + offset_x, y_text + offset_y), line, font=font_main, fill=(0, 0, 0))
                
        # Fill color (First line yellow, others white for high contrast)
        fill_color = (255, 255, 0) if i == 0 else (255, 255, 255)
        draw.text((x_text, y_text), line, font=font_main, fill=fill_color)
        
        y_text += line_height

    # Add a "NEW" viral badge in the corner
    badge_x, badge_y = 50, 50
    badge_w, badge_h = 150, 60
    draw.rectangle([badge_x, badge_y, badge_x + badge_w, badge_y + badge_h], fill=(255, 0, 0))
    
    try:
        bbox = draw.textbbox((0, 0), "NEW", font=font_badge)
        btw, bth = bbox[2] - bbox[0], bbox[3] - bbox[1]
    except: btw, bth = draw.textsize("NEW", font=font_badge)
    
    draw.text((badge_x + (badge_w - btw)/2, badge_y + (badge_h - bth)/2 - 5), "NEW", font=font_badge, fill=(255, 255, 255))

    bg_image.save(output_path)
    return output_path
