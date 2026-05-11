import os
import requests
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env"), override=True)
DID_API_KEY = os.getenv("DID_API_KEY")

def generate_talking_avatar(script_text: str, source_image_url: str = None) -> str:
    """
    Generates a talking avatar video using the D-ID API.
    Note: Requires DID_API_KEY in the .env file.
    """
    if not DID_API_KEY:
        print("D-ID API Key missing. Skipping avatar generation.")
        return None
        
    url = "https://api.d-id.com/talks"
    
    headers = {
        "accept": "application/json",
        "content-type": "application/json"
    }
    
    auth = None
    if ":" in DID_API_KEY:
        user, passw = DID_API_KEY.split(":")
        auth = (user, passw)
    else:
        headers["authorization"] = f"Basic {DID_API_KEY}"
    
    # Default avatar image if none provided
    if not source_image_url:
        source_image_url = "https://d-id-public-bucket.s3.us-west-2.amazonaws.com/alice.jpg"
        
    payload = {
        "source_url": source_image_url,
        "script": {
            "type": "text",
            "input": script_text,
            "provider": {
                "type": "microsoft",
                "voice_id": "en-US-ChristopherNeural"
            }
        },
        "config": {
            "fluent": "false",
            "pad_audio": "0.0"
        }
    }
    
    try:
        response = requests.post(url, json=payload, headers=headers, auth=auth)
        if response.status_code == 201:
            data = response.json()
            talk_id = data.get("id")
            print(f"D-ID Talk created with ID: {talk_id}. Waiting for completion...")
            
            # Polling for result (simplified for demo)
            import time
            for _ in range(30):
                time.sleep(10)
                status_res = requests.get(f"{url}/{talk_id}", headers=headers).json()
                if status_res.get("status") == "done":
                    return status_res.get("result_url")
                    
            return None
        else:
            raise Exception(f"D-ID API Error: {response.text}")
    except Exception as e:
        print(f"Error calling D-ID: {e}")
        raise e
