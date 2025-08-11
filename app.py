#!/usr/bin/env python3
"""
Music Downloader & Organizer - Flask Web Application
Run this file to start the application: python app.py
"""

import os
import subprocess
import sys
from pathlib import Path
from flask import Flask, render_template, request, send_file, jsonify
from organize_music import organize_music
import json
import re

app = Flask(__name__)
def extract_youtube_music_link_from_output(stdout_text, stderr_text):
    """Extract YouTube Music link from SpotDL output"""
    try:
        # Combine stdout and stderr to search for the link
        combined_output = f"{stdout_text}\n{stderr_text}"
        
        # Look for YouTube Music URLs in the output
        youtube_music_patterns = [
            # Pattern for URLs after "AudioProviderError: YT-DLP download error -" (most common)
            r'AudioProviderError: YT-DLP download error -\s*\n(https://music\.youtube\.com/watch\?v=[a-zA-Z0-9_-]+)\.?',
            # Pattern for URLs after "YT-DLP download error -"
            r'YT-DLP download error -\s*\n(https://music\.youtube\.com/watch\?v=[a-zA-Z0-9_-]+)\.?',
            # Pattern for direct YouTube Music URLs with optional trailing period
            r'(https://music\.youtube\.com/watch\?v=[a-zA-Z0-9_-]+)\.?',
        ]
        
        print(f"DEBUG: Searching for YouTube Music link in output:")
        print(f"Combined output: {repr(combined_output)}")
        
        for pattern in youtube_music_patterns:
            print(f"DEBUG: Trying pattern: {pattern}")
            matches = re.findall(pattern, combined_output)
            print(f"DEBUG: Matches found: {matches}")
            if matches:
                youtube_music_url = matches[0].rstrip('.')  # Remove trailing period if present
                print(f"DEBUG: Found YouTube Music URL: {youtube_music_url}")
                return youtube_music_url
        
        print("DEBUG: No YouTube Music link found in output")
        return None
    except Exception as e:
        print(f"Error extracting YouTube Music link: {e}")
        return None


# Use local downloads directory
DOWNLOAD_DIR = os.path.join(os.getcwd(), 'downloads')

os.makedirs(DOWNLOAD_DIR, exist_ok=True)

def extract_spotify_track_info(url):
    """Extract track information from Spotify URL"""
    try:
        # Try to extract track ID from various Spotify URL formats
        track_id = None
        if '/track/' in url:
            track_id = url.split('/track/')[-1].split('?')[0]
        elif 'spotify:track:' in url:
            track_id = url.split('spotify:track:')[-1]
        
        if not track_id:
            return None
        
        # For now, return basic info that can be extracted from URL
        # In a full implementation, you'd use Spotify API here
        return {
            'id': track_id,
            'title': 'Unknown Title',
            'artist': 'Unknown Artist',
            'album': 'Unknown Album',
            'duration': None,
            'url': url
        }
    except Exception as e:
        print(f"Error extracting Spotify track info: {e}")
        return None

def search_youtube_music(track_info):
    """Search for YouTube Music alternatives based on track info"""
    try:
        from ytmusicapi import YTMusic
        
        # Initialize YTMusic
        ytmusic = YTMusic()
        
        # Create search query
        query = f"{track_info.get('artist', '')} {track_info.get('title', '')}"
        if not query.strip():
            return []
        
        # Search for songs
        search_results = ytmusic.search(query, filter="songs", limit=5)
        
        alternatives = []
        for result in search_results:
            try:
                # Extract video ID and create YouTube Music URL
                video_id = result.get('videoId')
                if not video_id:
                    continue
                
                youtube_music_url = f"https://music.youtube.com/watch?v={video_id}"
                
                # Get duration in seconds
                duration = None
                if result.get('duration_seconds'):
                    duration = result['duration_seconds']
                elif result.get('duration'):
                    # Parse duration string like "3:45"
                    duration_str = result['duration']
                    try:
                        parts = duration_str.split(':')
                        if len(parts) == 2:
                            duration = int(parts[0]) * 60 + int(parts[1])
                    except:
                        pass
                
                # Get artist names
                artists = result.get('artists', [])
                artist_names = []
                for artist in artists:
                    if isinstance(artist, dict) and 'name' in artist:
                        artist_names.append(artist['name'])
                    elif isinstance(artist, str):
                        artist_names.append(artist)
                
                uploader = ', '.join(artist_names) if artist_names else 'Unknown Artist'
                
                alternative = {
                    'title': result.get('title', 'Unknown Title'),
                    'uploader': uploader,
                    'url': youtube_music_url,
                    'duration': duration,
                    'video_id': video_id
                }
                
                alternatives.append(alternative)
                
            except Exception as e:
                print(f"Error processing search result: {e}")
                continue
        
        return alternatives
        
    except ImportError:
        print("ytmusicapi not available for YouTube Music search")
        return []
    except Exception as e:
        print(f"Error searching YouTube Music: {e}")
        return []

def find_executable(name):
    """Find executable in PATH or common locations"""
    # Try PATH first
    try:
        # Use 'where' on Windows, 'which' on Unix-like systems
        cmd = 'where' if os.name == 'nt' else 'which'
        result = subprocess.run([cmd, name], capture_output=True, text=True)
        if result.returncode == 0:
            path = result.stdout.strip().split('\n')[0]  # Get first result
            if os.path.exists(path):
                return path
    except:
        pass
    
    # Check portable version in project directory
    if os.name == 'nt':  # Windows
        portable_path = os.path.join(os.getcwd(), 'ffmpeg', f'{name}.exe')
        if os.path.exists(portable_path):
            return portable_path
    else:  # Unix-like systems
        portable_path = os.path.join(os.getcwd(), 'ffmpeg', name)
        if os.path.exists(portable_path):
            return portable_path
    
    # Try common locations
    if os.name == 'nt':  # Windows
        common_paths = [
            f'C:\\ffmpeg\\bin\\{name}.exe',
            f'C:\\Program Files\\ffmpeg\\bin\\{name}.exe',
            f'C:\\Program Files (x86)\\ffmpeg\\bin\\{name}.exe',
            f'{os.environ.get("USERPROFILE", "")}\\ffmpeg\\bin\\{name}.exe',
        ]
    else:  # Unix-like systems
        common_paths = [
            f'/usr/bin/{name}',
            f'/usr/local/bin/{name}',
            f'/opt/homebrew/bin/{name}',  # macOS Homebrew
            f'/snap/bin/{name}',  # Snap packages
        ]
    
    for path in common_paths:
        if path and os.path.exists(path):
            return path
    
    return name  # Fallback to name in PATH

def test_ffmpeg():
    """Test if FFmpeg is working properly"""
    try:
        ffmpeg_path = find_executable('ffmpeg')
        result = subprocess.run([ffmpeg_path, '-version'], 
                              capture_output=True, text=True, timeout=10)
        return result.returncode == 0, ffmpeg_path
    except Exception as e:
        return False, str(e)

def setup_directories():
    """Create necessary directories"""
    directories = ['downloads', 'downloads/organized']
    for directory in directories:
        Path(directory).mkdir(parents=True, exist_ok=True)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/download', methods=['POST'])
def download():
    # Handle FFmpeg test requests
    if request.is_json:
        data = request.get_json()
        if data and data.get('test_ffmpeg'):
            ffmpeg_works, ffmpeg_info = test_ffmpeg()
            return jsonify({
                "ffmpeg_working": ffmpeg_works,
                "ffmpeg_path": ffmpeg_info if ffmpeg_works else None,
                "ffmpeg_error": ffmpeg_info if not ffmpeg_works else None
            })
    
    url = request.form.get('url') if request.form else None
    if not url:
        return jsonify({"error": "No URL provided"}), 400

    files_before = set(os.listdir(DOWNLOAD_DIR))

    try:
        # Decide which tool to use based on the link
        if "spotify" in url.lower():
            # Spotify link -> use SpotDL (mp3 or best default)
            ffmpeg_path = find_executable('ffmpeg')
            
            # First, try to extract track information
            track_info = extract_spotify_track_info(url)
            
            # Try a quick SpotDL download first
            command = [
                'spotdl',
                'download',
                url,
                '--output', DOWNLOAD_DIR,
                '--format', 'mp3',
                '--bitrate', '320k',
                '--ffmpeg', ffmpeg_path,
                '--audio', 'youtube-music',
                '--max-retries', '2'
            ]
            
            result = subprocess.run(command, capture_output=True, text=True, timeout=60)
            
            print("=== SpotDL Download Attempt ===")
            print(" ".join(command))
            print("=== STDOUT ===")
            print(result.stdout)
            print("=== STDERR ===")
            print(result.stderr)
            print("Return code:", result.returncode)
            print("========================")
            
            # Check if download was successful
            files_after = set(os.listdir(DOWNLOAD_DIR))
            new_files = list(files_after - files_before)
            
            if len(new_files) > 0 and result.returncode == 0:
                # Success with SpotDL
                pass  # Continue to success handling below
            else:
                # Check for specific error types
                combined_output = f"{result.stdout}\n{result.stderr}".lower()
                
                # First, try to extract YouTube Music link from SpotDL output
                youtube_music_link = extract_youtube_music_link_from_output(result.stdout, result.stderr)
                
                if youtube_music_link:
                    # Return the YouTube Music link with instructions
                    return jsonify({
                        "error": "SpotDL found the song on YouTube Music but couldn't download it directly. Please use the link below to get a shareable version.",
                        "spotify_track_info": track_info,
                        "youtube_music_link": youtube_music_link,
                        "show_youtube_music_link": True,
                        "instructions": [
                            "1. Click the YouTube Music link below to open it in a new tab",
                            "2. On YouTube Music, click the 3-dot menu (⋮) next to the song",
                            "3. Select 'Share' from the menu",
                            "4. Copy the share link that appears",
                            "5. Come back here and paste that share link in the input field",
                            "6. Click 'Download' to download the song"
                        ],
                        "suggestion": "The shareable link from YouTube Music works much better for downloading.",
                        "success": False
                    }), 400
                
                # SSL Certificate errors
                ssl_certificate_error = any(error in combined_output for error in [
                    'ssl: certificate_verify_failed',
                    'certificate verify failed',
                    'self signed certificate',
                    'sslerror',
                    'sslcertverificationerror'
                ])
                
                # YouTube Music API errors
                ytmusic_api_error = any(error in combined_output for error in [
                    'keyerror: \'header\'',
                    'unable to find \'header\'',
                    'ytmusicapi',
                    'navigation.py',
                    'keyerror:',
                    'audioprovidererror'
                ]) and not ssl_certificate_error  # Don't treat SSL errors as API errors
                
                if ssl_certificate_error:
                    # SSL Certificate issues - provide manual search guidance
                    return jsonify({
                        "error": "SSL certificate verification failed. This is usually due to network security settings or corporate firewalls blocking access to YouTube Music.",
                        "spotify_track_info": track_info,
                        "manual_search_required": True,
                        "instructions": [
                            "1. Open YouTube Music in your browser",
                            "2. Search for the song using the search query below",
                            "3. Find the correct song and click the 3-dot menu (⋮)",
                            "4. Select 'Share' from the menu",
                            "5. Copy the share link that appears",
                            "6. Come back here and paste that share link in the input field",
                            "7. Click 'Download' to download the song"
                        ],
                        "search_query": f"{track_info.get('artist', 'Unknown')} {track_info.get('title', 'Unknown')}" if track_info else None,
                        "youtube_music_url": "https://music.youtube.com",
                        "suggestion": "Manual search and download should work perfectly once you get the shareable link.",
                        "success": False,
                        "show_manual_search": True
                    }), 400
                elif ytmusic_api_error:
                    # YouTube Music API is having issues, provide manual search guidance
                    return jsonify({
                        "error": "YouTube Music API is currently experiencing issues. SpotDL cannot automatically find the song.",
                        "spotify_track_info": track_info,
                        "manual_search_required": True,
                        "instructions": [
                            "1. Open YouTube Music in your browser",
                            "2. Search for the song using the search query below",
                            "3. Find the correct song and click the 3-dot menu (⋮)",
                            "4. Select 'Share' from the menu",
                            "5. Copy the share link that appears",
                            "6. Come back here and paste that share link in the input field",
                            "7. Click 'Download' to download the song"
                        ],
                        "search_query": f"{track_info.get('artist', 'Unknown')} {track_info.get('title', 'Unknown')}" if track_info else None,
                        "youtube_music_url": "https://music.youtube.com",
                        "suggestion": "This is usually a temporary issue with YouTube Music's API. Manual search should work perfectly.",
                        "success": False,
                        "show_manual_search": True
                    }), 400
                
                # If no YouTube Music link found, search for alternatives
                if track_info:
                    # If no direct link found, search for alternatives
                    youtube_music_results = search_youtube_music(track_info)
                    
                    if youtube_music_results:
                        # Return YouTube Music alternatives to user
                        return jsonify({
                            "error": "Spotify download failed. Here are YouTube Music alternatives:",
                            "spotify_track_info": track_info,
                            "youtube_music_alternatives": youtube_music_results,
                            "suggestion": f"Please try downloading directly from YouTube Music using one of these links:",
                            "success": False,
                            "show_alternatives": True
                        }), 400
                    else:
                        return jsonify({
                            "error": f"Spotify download failed and no YouTube Music alternatives found for: {track_info.get('artist', 'Unknown')} - {track_info.get('title', 'Unknown')}",
                            "spotify_track_info": track_info,
                            "suggestion": "Please search manually on YouTube Music and paste the link here.",
                            "success": False
                        }), 400
                else:
                    return jsonify({
                        "error": "Spotify download failed and could not extract track information. Please try with a YouTube Music link instead.",
                        "success": False
                    }), 400
        elif any(domain in url.lower() for domain in ["youtube.com", "youtu.be", "music.youtube"]):
            # YouTube or YouTube Music -> use yt-dlp
            ffmpeg_path = find_executable('ffmpeg')
            
            # Test FFmpeg before proceeding
            ffmpeg_works, ffmpeg_info = test_ffmpeg()
            if not ffmpeg_works:
                return jsonify({
                    "error": f"FFmpeg is not working properly: {ffmpeg_info}. Please check your FFmpeg installation.",
                    "success": False
                }), 500
            
            command = [
                'yt-dlp',
                '-x',
                '--audio-format', 'mp3',
                '--audio-quality', '0',  # Best quality
                '--ffmpeg-location', ffmpeg_path,
                '-o', os.path.join(DOWNLOAD_DIR, '%(title)s.%(ext)s'),
                '--embed-metadata',
                '--add-metadata',
                '--prefer-ffmpeg',
                url
            ]
            
            result = subprocess.run(command, capture_output=True, text=True, timeout=120)
            
            print("=== Download Command ===")
            print(" ".join(command))
            print("=== STDOUT ===")
            print(result.stdout)
            print("=== STDERR ===")
            print(result.stderr)
            print("Return code:", result.returncode)
            print("========================")
        else:
            # Fallback
            command = [
                'spotdl',
                'download',
                url,
                '--output', DOWNLOAD_DIR
            ]
            
            result = subprocess.run(command, capture_output=True, text=True, timeout=120)

        # Check if download was successful (even with post-processing warnings)
        files_after = set(os.listdir(DOWNLOAD_DIR))
        new_files = list(files_after - files_before)
        
        # More specific success detection
        download_successful = len(new_files) > 0
        
        # Check for specific error patterns that indicate actual download failure
        stderr_lower = result.stderr.lower()
        stdout_lower = result.stdout.lower()
        
        # Check for SpotDL specific errors
        spotdl_errors = any(error in stdout_lower for error in [
            'audioprovidererror',
            'yt-dlp download error',
            'no results found',
            'failed to get metadata',
            'track not found',
            'youtube music is not available',
            'video is not available',
            'private video',
            'sign in to confirm'
        ])
        
        # Check for Spotify-specific errors
        spotify_auth_failed = any(error in stderr_lower or error in stdout_lower for error in [
            'login failed',
            'authentication failed',
            'invalid credentials',
            'spotify login required',
            'premium account required',
            'region restricted'
        ])
        
        actual_download_failed = any(error in stderr_lower for error in [
            'video unavailable',
            'private video',
            'video not found',
            'unable to download',
            'no video formats found',
            'sign in to confirm',
            'this video is not available',
            'requested format not available',
            'failed to download',
            'error occurred'
        ])
        
        # Check for FFmpeg-specific issues
        ffmpeg_issues = any(issue in stderr_lower or issue in stdout_lower for issue in [
            'ffmpeg not found',
            'ffprobe not found',
            'conversion failed',
            'postprocessing failed'
        ])
        
        if download_successful and not actual_download_failed:
            # Determine success message based on return code and FFmpeg issues
            if result.returncode == 0 and not ffmpeg_issues:
                message = "Download completed successfully!"
                warning = False
            elif ffmpeg_issues:
                message = "Download completed! Audio file may need manual conversion - FFmpeg processing had issues."
                warning = True
            else:
                message = "Download completed! Some post-processing warnings occurred but files are ready."
                warning = True
            
            return jsonify({
                "message": message,
                "files": new_files if new_files else [],
                "success": True,
                "warning": warning,
                "ffmpeg_path": find_executable('ffmpeg') if not ffmpeg_issues else None
            }), 200
        else:
            # Provide more specific error messages
            if spotdl_errors and "spotify" in url.lower():
                error_message = "SpotDL encountered an issue downloading from YouTube Music. This could be due to: 1) Track not available on YouTube Music, 2) Regional restrictions, 3) yt-dlp version compatibility. Try updating SpotDL: 'pip install --upgrade spotdl'"
            elif spotify_auth_failed:
                error_message = "Spotify download failed. This could be due to: 1) Track not available in your region, 2) Premium-only track, 3) SpotDL authentication issues. Try using YouTube Music instead."
                error_message = f"Download failed due to FFmpeg issues. FFmpeg path: {find_executable('ffmpeg')}. Please check your FFmpeg installation."
            else:
                error_message = f"Download failed. Please check the URL and try again. Error details: {result.stderr[:200] if result.stderr else 'Unknown error'}"
                
            # Add stdout details for SpotDL errors since they appear in stdout
            if spotdl_errors and result.stdout:
                error_message += f"\n\nDetailed error: {result.stdout[:300]}"
                
            return jsonify({
                "error": error_message,
                "details": result.stderr,
                "stdout_details": result.stdout if spotdl_errors else None,
                "ffmpeg_path": find_executable('ffmpeg'),
                "success": False
            }), 500

    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({
            "error": str(e),
            "success": False
        }), 500

@app.route('/download/<filename>')
def download_file(filename):
    file_path = os.path.join(DOWNLOAD_DIR, filename)
    if os.path.exists(file_path):
        return send_file(file_path, as_attachment=True)
    else:
        return "File not found", 404

@app.route('/organize', methods=['POST'])
def organize():
    try:
        organize_music()
        return jsonify({"message": "Music organized successfully"}), 200
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500

def main():
    """Main function to start the application"""
    # Skip startup checks if this is Flask's reloader process
    if os.environ.get('WERKZEUG_RUN_MAIN') == 'true':
        # This is the reloader process, just start the app
        try:
            app.run(debug=True, host='0.0.0.0', port=5000)
        except KeyboardInterrupt:
            print("\n👋 Goodbye!")
            return 0
        except Exception as e:
            print(f"\n❌ Error: {e}")
            return 1
        return
    
    print("🎵 Music Downloader & Organizer")
    print("=" * 40)
    
    # Test SpotDL installation
    try:
        spotdl_result = subprocess.run(['spotdl', '--version'], 
                                     capture_output=True, text=True, timeout=10)
        if spotdl_result.returncode == 0:
            print(f"✅ SpotDL found and working: {spotdl_result.stdout.strip()}")
        else:
            print(f"⚠️  SpotDL issue detected: {spotdl_result.stderr}")
    except Exception as e:
        print(f"⚠️  SpotDL not found or not working: {e}")
        print("   Spotify downloads will not work. Install with: pip install spotdl")
    
    # Test FFmpeg installation
    ffmpeg_works, ffmpeg_info = test_ffmpeg()
    if ffmpeg_works:
        print(f"✅ FFmpeg found and working: {ffmpeg_info}")
    else:
        print(f"⚠️  FFmpeg issue detected: {ffmpeg_info}")
        print("   Audio conversion may not work properly.")
    
    # Test yt-dlp installation
    try:
        ytdlp_result = subprocess.run(['yt-dlp', '--version'], 
                                    capture_output=True, text=True, timeout=10)
        if ytdlp_result.returncode == 0:
            print(f"✅ yt-dlp found and working: {ytdlp_result.stdout.strip()}")
        else:
            print(f"⚠️  yt-dlp issue detected: {ytdlp_result.stderr}")
    except Exception as e:
        print(f"⚠️  yt-dlp not found or not working: {e}")
        print("   YouTube downloads will not work. Install with: pip install yt-dlp")
    
    print("📋 Please ensure you have installed:")
    print("   • Python 3.7+")
    print("   • FFmpeg (for audio processing)")
    print("   • SpotDL (for Spotify downloads)")
    print("   • yt-dlp (for YouTube downloads)")
    print("   • All Python dependencies (pip install -r requirements.txt)")
    print("\n📖 See README.md for detailed installation instructions")
    
    # Setup directories
    setup_directories()
    print("📁 Directories created")
    
    # Start Flask app
    print("🚀 Starting application...")
    print("📍 Open: http://localhost:5000")
    print("🛑 Press Ctrl+C to stop")
    print("-" * 40)
    
    try:
        app.run(debug=True, host='0.0.0.0', port=5000)
    except KeyboardInterrupt:
        print("\n👋 Goodbye!")
        return 0
    except Exception as e:
        print(f"\n❌ Error: {e}")
        return 1

if __name__ == '__main__':
    sys.exit(main())