import os
import requests
from PIL import Image
from io import BytesIO

def generate_cartoon_image(prompt: str, output_name: str, style_preset: str = "Disney") -> str:
    """
    Generates a stylized image using the free Pollinations.ai API.
    Supports different style presets!
    """
    output_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "generated_assets", "clips")
    os.makedirs(output_dir, exist_ok=True)
    output_path = os.path.join(output_dir, output_name)
    
    # Map presets to prompt additions
    styles = {
        "Disney": "3D Disney Pixar style cartoon animation, vibrant colors, cute",
        "Anime": "Japanese anime style, Studio Ghibli, hand drawn look, detailed, beautiful",
        "Watercolor": "beautiful watercolor painting style, soft edges, artistic, masterpiece",
        "Cyberpunk": "cyberpunk style, neon lights, dark background, futuristic, synthwave",
        "Comic": "vintage comic book style, bold lines, dot shading, retro marvel style"
    }
    
    style_text = styles.get(style_preset, styles["Disney"])
    enhanced_prompt = f"{style_text} of {prompt}, high quality"
    
    # URL encode the prompt
    import urllib.parse
    encoded_prompt = urllib.parse.quote(enhanced_prompt)
    
    url = f"https://image.pollinations.ai/prompt/{encoded_prompt}?width=1280&height=720&nologo=true"
    
    try:
        print(f"Generating free {style_preset} visual for: {prompt}...")
        response = requests.get(url, timeout=30)
        if response.status_code == 200:
            img = Image.open(BytesIO(response.content))
            img.save(output_path)
            return output_path
        else:
            print(f"Failed to generate image. Status: {response.status_code}")
            return None
    except Exception as e:
        print(f"Error generating image: {e}")
        return None
