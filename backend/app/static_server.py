# Simple static file server for frontend
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
import os

def setup_static_files(app):
    """Setup static file serving for the frontend"""
    frontend_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "frontend")
    
    if os.path.exists(frontend_dir):
        # Serve frontend files
        @app.get("/")
        async def serve_frontend():
            return FileResponse(os.path.join(frontend_dir, "index.html"))
        
        @app.get("/app.js")
        async def serve_js():
            return FileResponse(os.path.join(frontend_dir, "app.js"))
