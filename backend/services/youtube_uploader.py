import os
import google_auth_oauthlib.flow
import googleapiclient.discovery
import googleapiclient.errors
from googleapiclient.http import MediaFileUpload

# Required Scopes for YouTube Upload
SCOPES = ["https://www.googleapis.com/auth/youtube.upload"]

def upload_to_youtube(video_path, title, description, tags):
    """
    Uploads the generated video to YouTube using the YouTube Data API.
    Note: Requires client_secrets.json from Google Cloud Console.
    """
    os.environ["OAUTHLIB_INSECURE_TRANSPORT"] = "1"
    api_service_name = "youtube"
    api_version = "v3"
    client_secrets_file = "client_secrets.json"

    if not os.path.exists(client_secrets_file):
        return {"status": "error", "message": "client_secrets.json not found. Please set up Google Cloud API."}

    try:
        # Get credentials and create an API client
        flow = google_auth_oauthlib.flow.InstalledAppFlow.from_client_secrets_file(
            client_secrets_file, SCOPES
        )
        credentials = flow.run_local_server(port=0)
        youtube = googleapiclient.discovery.build(
            api_service_name, api_version, credentials=credentials
        )

        request_body = {
            "snippet": {
                "title": title,
                "description": description,
                "tags": tags,
                "categoryId": "22", # People & Blogs
                "defaultLanguage": "en"
            },
            "status": {
                "privacyStatus": "private", # Start as private for safety
                "selfDeclaredMadeForKids": False
            }
        }

        media = MediaFileUpload(video_path, chunksize=-1, resumable=True)
        
        print(f"Uploading video to YouTube: {title}...")
        request = youtube.videos().insert(
            part="snippet,status",
            body=request_body,
            media_body=media
        )
        response = request.execute()

        return {"status": "success", "video_id": response.get("id")}
        
    except Exception as e:
        return {"status": "error", "message": str(e)}
