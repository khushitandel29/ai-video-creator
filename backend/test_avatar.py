import sys
import os
sys.path.append(os.path.dirname(__file__))

from services.avatar_generator import generate_talking_avatar

print("Testing Avatar Generation...")
try:
    url = generate_talking_avatar("Hello world, this is a test from the AI assistant.")
    print(f"Result URL: {url}")
except Exception as e:
    print(f"Error: {e}")
