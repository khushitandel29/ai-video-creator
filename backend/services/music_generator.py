import os
import requests
import random

def get_background_music(mood="educational"):
    """
    Returns a path to a royalty-free background music track based on the mood.
    """
    music_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "assets", "music")
    os.makedirs(music_dir, exist_ok=True)
    
    # Mood-based music libraries
    libraries = {
        "motivational": [
            "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
            "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3"
        ],
        "energetic": [
            "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
            "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3"
        ],
        "suspenseful": [
            "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3"
        ],
        "calm": [
            "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
            "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3"
        ],
        "educational": [
            "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3",
            "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3"
        ]
    }
    
    tracks = libraries.get(mood, libraries["educational"])
    selected_url = random.choice(tracks)
    filename = f"{mood}_{selected_url.split('/')[-1]}"
    music_path = os.path.join(music_dir, filename)
    
    if not os.path.exists(music_path):
        print(f"Downloading {mood} music...")
        try:
            r = requests.get(selected_url)
            with open(music_path, 'wb') as f:
                f.write(r.content)
        except:
            return None
            
    return music_path
