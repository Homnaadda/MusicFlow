# MusicFlow - Professional Music Downloader & Organizer

A sophisticated Flask web application that provides professional-grade music downloading and organization capabilities from multiple streaming platforms including Spotify, YouTube, and YouTube Music.

## 🎵 Project Overview

MusicFlow is a comprehensive music management platform that combines powerful downloading capabilities with intelligent organization features. Built with Flask and modern web technologies, it offers a sleek, responsive interface for managing your music library with professional-grade tools and automation.

### Key Features

- **🎧 Multi-Platform Support**: Download from Spotify, YouTube, and YouTube Music
- **🎨 Modern UI/UX**: Beautiful dark/light theme with responsive design
- **📁 Smart Organization**: Automatic metadata fetching and album-based organization
- **🖼️ Album Artwork**: High-quality cover art downloading and embedding
- **⚡ Batch Processing**: Download multiple tracks simultaneously
- **📊 Analytics Dashboard**: Track downloads, storage usage, and system status
- **🔄 Real-time Updates**: Live progress tracking and status notifications
- **⚙️ Advanced Settings**: Customizable audio formats, quality, and organization options

## 🏗️ Architecture

### Backend Components

- **`app.py`**: Main Flask application with comprehensive download logic
- **`organize_music.py`**: Music organization engine with metadata enhancement
- **`requirements.txt`**: Python dependencies management

### Frontend Components

- **`templates/index.html`**: Modern single-page application interface
- **`static/styles.css`**: Professional CSS with dark/light themes and responsive design
- **`static/scripts.js`**: Interactive JavaScript functionality
- **`static/`**: Icons and assets for the application

## 🚀 Features Deep Dive

### Download Engine
- **SpotDL Integration**: High-quality Spotify track downloading
- **yt-dlp Support**: YouTube and YouTube Music processing
- **FFmpeg Processing**: Audio conversion and quality optimization
- **Error Handling**: Comprehensive fallback mechanisms and user guidance

### Organization System
- **Metadata Fetching**: MusicBrainz and YouTube Music API integration
- **Album Artwork**: Automatic high-resolution cover art downloading
- **Smart Folder Structure**: Organized by album with proper naming conventions
- **Duplicate Detection**: Prevents redundant downloads

### User Interface
- **Responsive Design**: Works seamlessly on desktop, tablet, and mobile
- **Theme System**: Professional dark/light mode with smooth transitions
- **Real-time Feedback**: Progress bars, status messages, and notifications
- **Accessibility**: Keyboard navigation and screen reader support

## 📋 Prerequisites

### Required Software

1. **Python 3.7+**
   - Windows: Download from [python.org](https://www.python.org/downloads/)
   - macOS: `brew install python`
   - Linux: `sudo apt install python3 python3-pip`

2. **FFmpeg** (Essential for audio processing)
   ```bash
   # Windows (using Chocolatey)
   choco install ffmpeg
   
   # macOS
   brew install ffmpeg
   
   # Ubuntu/Debian
   sudo apt install ffmpeg
   ```

3. **Git** (Optional, for cloning)
   ```bash
   # Install Git from git-scm.com or package manager
   ```

## 🛠️ Installation

### Quick Start

1. **Clone the Repository**
   ```bash
   git clone <repository-url>
   cd musicflow
   ```

2. **Create Virtual Environment**
   ```bash
   python -m venv venv
   
   # Activate (Windows)
   venv\Scripts\activate
   
   # Activate (macOS/Linux)
   source venv/bin/activate
   ```

3. **Install Dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Run the Application**
   ```bash
   python app.py
   ```

5. **Access the Interface**
   Open `http://localhost:5000` in your browser

### Manual Dependency Installation

```bash
# Core packages
pip install flask>=2.3.0 requests>=2.31.0
pip install spotdl>=4.2.0 yt-dlp>=2023.12.30
pip install mutagen>=1.47.0 ytmusicapi>=1.7.0
pip install Pillow>=10.0.0
```

## 🎯 Usage Guide

### Basic Download
1. Paste a music URL from Spotify, YouTube, or YouTube Music
2. Select platform (or use Auto-detect)
3. Click "Download Music"
4. Files are saved to `downloads/` folder

### Batch Download
1. Click "Batch Download" in Quick Actions
2. Enter multiple URLs (one per line)
3. Start batch processing

### Library Organization
1. After downloading, click "Organize Music Library"
2. Files are organized in `downloads/organized/` by album
3. Metadata and artwork are automatically added

### Supported URL Formats

**Spotify:**
- Track: `https://open.spotify.com/track/4iV5W9uYEdYUVa79Axb7Rh`
- Album: `https://open.spotify.com/album/1DFixLWuPkv3KT3TnV35m3`
- Playlist: `https://open.spotify.com/playlist/37i9dQZF1DX0XUsuxWHRQd`

**YouTube:**
- Video: `https://www.youtube.com/watch?v=dQw4w9WgXcQ`
- Playlist: `https://www.youtube.com/playlist?list=PLrAXtmRdnEQy6nuLMt9xaJGA6H_VjlXEL`

**YouTube Music:**
- Track: `https://music.youtube.com/watch?v=dQw4w9WgXcQ`
- Album: `https://music.youtube.com/browse/MPREb_REeFqNKtllm`

## 🔧 Configuration

### Audio Settings
- **Formats**: MP3, FLAC, WAV, M4A
- **Quality**: 128kbps to 320kbps
- **Bitrate**: Configurable per download

### Organization Options
- Auto-organize after download
- Metadata fetching from multiple sources
- High-quality album artwork
- Custom folder structures

## 📁 Project Structure

```
musicflow/
├── app.py                 # Main Flask application
├── organize_music.py      # Music organization engine
├── requirements.txt       # Python dependencies
├── README.md             # Project documentation
├── templates/
│   └── index.html        # Main web interface
├── static/
│   ├── styles.css        # Professional styling
│   ├── scripts.js        # Frontend functionality
│   └── *.png            # Icons and assets
├── downloads/            # Downloaded music (auto-created)
│   └── organized/       # Organized library (auto-created)
└── .github/             # GitHub Actions (optional)
    └── workflows/
        └── docker-image.yml
```

## 🐛 Troubleshooting

### Common Issues

**FFmpeg not found:**
```bash
# Test FFmpeg installation
ffmpeg -version

# Add to PATH or install in project directory
```

**Download failures:**
- Check URL accessibility
- Verify internet connection
- Ensure FFmpeg is working
- Try different quality settings

**Permission errors:**
```bash
# Use virtual environment
python -m venv venv
source venv/bin/activate  # or venv\Scripts\activate on Windows
pip install -r requirements.txt
```

## 🚀 Advanced Features

### System Monitoring
- Real-time FFmpeg, SpotDL, and yt-dlp status
- Storage usage tracking
- Download history and analytics

### Error Recovery
- Automatic fallback mechanisms
- YouTube Music alternative suggestions
- Manual search guidance for failed downloads

### Performance Optimization
- Efficient batch processing
- Smart duplicate detection
- Optimized metadata fetching

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- **SpotDL**: Spotify downloading capabilities
- **yt-dlp**: YouTube processing engine
- **FFmpeg**: Audio processing and conversion
- **MusicBrainz**: Metadata and album information
- **YouTube Music API**: Enhanced metadata fetching

## 📞 Support

For support, issues, or feature requests:
1. Check the troubleshooting section
2. Search existing GitHub issues
3. Create a new issue with detailed information
4. Include system information and error logs

---

**Created by Homnaadda** - Professional Music Management Platform

*MusicFlow combines the power of modern web technologies with professional-grade music processing to deliver an exceptional user experience for music enthusiasts and professionals alike.*#   M u s i c F l o w  
 