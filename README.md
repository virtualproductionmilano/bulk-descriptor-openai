# Bulk Image Descriptor for LoRA Training

🚀 A production-ready Node.js TypeScript CLI tool that generates high-quality, detailed descriptions for images using OpenAI's Vision API, specifically optimized for LoRA (Low-Rank Adaptation) training workflows.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js Version](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9.2-blue)](https://www.typescriptlang.org/)

## Features

- 🤖 **OpenAI Vision API Integration** - Leverages GPT-4 Vision for high-quality image descriptions
- 🎯 **LoRA Training Optimized** - Supports both style and character training modes
- ⚡ **Concurrent Processing** - Configurable concurrency for efficient batch processing
- 🔄 **Retry Logic** - Robust error handling with automatic retries
- 📊 **Progress Tracking** - Real-time progress bars and detailed statistics
- 🎨 **Rich CLI Interface** - Colored output and intuitive commands
- ⚙️ **Flexible Configuration** - JSON-based config with environment variable support
- 📁 **Kohya Compatible** - Generates .txt files following Kohya training conventions

## Prerequisites

- **Node.js 18.0.0 or higher** - [Download here](https://nodejs.org/)
- **OpenAI API Key** - [Get your key here](https://platform.openai.com/api-keys)
- **Images to process** - Supported formats: JPG, JPEG, PNG, WebP, GIF

## Installation

### Option 1: Quick Start (Recommended)

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd bulk-descriptor-openai
   ```

2. **Run the automated setup:**
   ```bash
   # On Windows
   runme.bat
   
   # On macOS/Linux
   chmod +x runme.sh && ./runme.sh
   ```
   
   The script will automatically:
   - Install dependencies
   - Check your environment setup
   - Build the project
   - Guide you through configuration
   - Start processing your images

### Option 2: Manual Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Build the project:**
   ```bash
   npm run build
   ```

3. **Set up environment:**
   ```bash
   # Create .env file
   echo "OPENAI_API_KEY=your_openai_api_key_here" > .env
   ```

## Quick Start

### 🚀 Super Quick Start (Windows)

1. **Run the batch file:**
   ```cmd
   runme.bat
   ```
   This handles everything automatically!

### 📋 Manual Quick Start

1. **Set up your API key:**
   Create a `.env` file in the project root:
   ```bash
   OPENAI_API_KEY=sk-your-actual-openai-api-key-here
   ```

2. **Add your images:**
   Place your images in the `./images` directory

3. **Process your images:**
   ```bash
   npm start process --verbose
   ```

### 🎯 Training Mode Configuration

The tool is pre-configured for **style LoRA training** with optimized prompts that generate:
- Direct, factual visual descriptions
- Focus on lighting, colors, composition, and textures
- Clean, unformatted text perfect for training
- No artistic interpretation or subjective analysis

For character training, modify the `lora.mode` in `config.json` to `"character"`.

## CLI Commands

### `init` - Initialize Project
Creates default configuration files and directory structure.

```bash
npm start init [options]

Options:
  -f, --force    Overwrite existing configuration files
```

### `process` - Process Images
Generates descriptions for all images in the input directory.

```bash
npm start process [options]

Options:
  -i, --input <path>        Input directory containing images (default: "./images")
  -c, --concurrency <num>   Number of concurrent requests (default: 3)
  --mode <mode>            LoRA training mode (style|character)
  --overwrite              Overwrite existing description files
  --no-overwrite           Skip existing description files
  -f, --force              Skip confirmation prompts
  --dry-run                Show what would be processed without processing
```

### `config` - Display Configuration
Shows the current configuration settings.

```bash
npm start config
```

### `validate` - Validate Setup
Validates configuration and tests OpenAI API connection.

```bash
npm start validate
```

### `status` - Show Status
Displays processing status and statistics for the current project.

```bash
npm start status [options]

Options:
  -i, --input <path>    Input directory to analyze (default: "./images")
```

## Configuration

### Environment Variables (`.env`)

```bash
# Required: OpenAI API key
OPENAI_API_KEY=your_openai_api_key_here

# Optional: Custom OpenAI base URL
# OPENAI_BASE_URL=https://api.openai.com/v1
```

### Configuration File (`config.json`)

The tool comes pre-configured with optimized settings for style LoRA training:

```json
{
  "openai": {
    "model": "gpt-4o",
    "maxTokens": 300,
    "temperature": 0.3
  },
  "images": {
    "inputDir": "./images",
    "supportedFormats": [".jpg", ".jpeg", ".png", ".webp", ".gif"],
    "maxSizeMB": 20
  },
  "processing": {
    "concurrency": 3,
    "retryAttempts": 3,
    "retryDelay": 1000,
    "timeout": 30000
  },
  "lora": {
    "mode": "style",
    "masterPrompt": "Describe exactly what you see in this image using direct, factual language. Focus on objects, people, clothing, colors, lighting conditions, textures, materials, spatial relationships, and visual composition. Use simple, clear sentences without artistic interpretation or style analysis.",
    "styleDescription": "Focus on visual elements that define the artistic approach: lighting quality, color treatment, composition techniques, and visual presentation methods",
    "additionalInstructions": "Write in plain descriptive sentences. Avoid phrases like 'this image shows', 'the image depicts', 'we can see', or 'there appears to be'. Start directly with what is visible. Do not analyze artistic style, mood, or meaning - only describe the concrete visual elements present in the image."
  },
  "output": {
    "overwriteExisting": false,
    "includeMetadata": false
  }
}
```

#### Key Optimizations:
- **Lower temperature (0.3)**: More consistent, factual descriptions
- **Optimized prompts**: Generate clean, direct descriptions without interpretation
- **GPT-4o model**: Latest model for better performance and cost efficiency
- **Focused instructions**: Eliminate subjective language and formatting
```

## LoRA Training Modes

### Style Mode
Optimized for training style LoRAs that capture artistic techniques, visual aesthetics, and rendering styles.

**Focus areas:**
- Artistic techniques and mediums
- Color palettes and lighting
- Composition and visual style
- Texture and rendering quality

### Character Mode
Optimized for training character LoRAs that capture specific characters, their features, and characteristics.

**Focus areas:**
- Character appearance and features
- Clothing and accessories
- Poses and expressions
- Character-specific details

## File Structure

```
bulk-descriptor-openai/
├── images/                 # Input images directory
├── config.json            # Configuration file
├── .env                   # Environment variables
├── src/                   # Source code
│   ├── cli/              # CLI interface
│   ├── config/           # Configuration management
│   ├── services/         # Core services
│   ├── types/            # TypeScript type definitions
│   └── utils/            # Utility functions
├── dist/                 # Compiled JavaScript
└── package.json          # Project dependencies
```

## Output Format

For each image file (e.g., `image001.jpg`), the tool generates a corresponding text file (`image001.txt`) containing the AI-generated description. This follows Kohya training conventions where the description file has the same name as the image file but with a `.txt` extension.

## Error Handling

The tool includes comprehensive error handling:

- **Network errors**: Automatic retries with exponential backoff
- **API rate limits**: Intelligent retry logic with proper delays
- **File system errors**: Graceful handling of permission and disk space issues
- **Configuration errors**: Clear validation messages and suggestions

## Performance Optimization

- **Concurrent processing**: Configurable concurrency to balance speed and API limits
- **Smart filtering**: Automatically skips already processed images (unless overwrite is enabled)
- **Progress tracking**: Real-time progress bars and ETA calculations
- **Memory efficient**: Streams large files and manages memory usage

## Development

### Scripts

```bash
npm run build      # Build the project
npm run dev        # Development mode with watch
npm run clean      # Clean build artifacts
npm run lint       # Run ESLint
npm run test       # Run tests
npm start <cmd>    # Run CLI commands
```

### Project Structure

- **CLI Layer** (`src/cli/`): Command-line interface and user interaction
- **Services Layer** (`src/services/`): Core business logic (OpenAI, image processing, batch processing)
- **Configuration Layer** (`src/config/`): Configuration management and validation
- **Types Layer** (`src/types/`): TypeScript type definitions
- **Utils Layer** (`src/utils/`): Shared utility functions

## Troubleshooting

### Quick Diagnostics

**First, always run the validation command:**
```bash
node dist/cli/index.js validate --verbose
```

### Common Issues

#### 🔑 API Key Issues

**"OpenAI API key is required" error:**
- Ensure your `.env` file exists in the project root
- Check that `OPENAI_API_KEY` is set with your actual key (starts with `sk-`)
- Verify no extra spaces or quotes around the key

**"Model 'gpt-4-vision-preview' not found" warning:**
- This is automatically fixed in the current version (uses `gpt-4o`)
- If you see this, your config.json needs updating

#### 📁 File and Directory Issues

**"No images found" message:**
- Create an `images` directory in the project root
- Add supported image files (JPG, JPEG, PNG, WebP, GIF)
- Check file permissions

**"Permission denied" errors:**
- Run as administrator on Windows
- Check file/folder permissions
- Ensure the images directory is writable

#### 🌐 Network and API Issues

**API rate limit errors:**
- Reduce `concurrency` in `config.json` (try 1 or 2)
- The tool automatically retries with backoff
- Check your OpenAI account usage limits

**Timeout errors:**
- Increase `timeout` in `config.json`
- Check your internet connection
- Try processing fewer images at once

#### 🔧 Build and Runtime Issues

**"Command not found" errors:**
- Run `npm run build` first
- Ensure Node.js 18+ is installed
- Check that `dist` directory exists

**TypeScript compilation errors:**
- Delete `node_modules` and run `npm install`
- Ensure TypeScript is installed: `npm install -g typescript`

### Advanced Troubleshooting

#### Enable Verbose Logging
```bash
node dist/cli/index.js process --verbose
```

#### Test Individual Components
```bash
# Test API connection
node dist/cli/index.js validate --verbose

# Check configuration
node dist/cli/index.js config

# Process single image (dry run)
node dist/cli/index.js process --dry-run --verbose
```

#### Reset Configuration
If you encounter persistent issues:
1. Delete `config.json`
2. Run `node dist/cli/index.js init`
3. Reconfigure your settings

### Getting Help

- **Validate setup**: `node dist/cli/index.js validate --verbose`
- **Check configuration**: `node dist/cli/index.js config`
- **View help**: `node dist/cli/index.js --help`
- **Command help**: `node dist/cli/index.js <command> --help`
- **Project status**: `node dist/cli/index.js status`

### Performance Tips

- **Slow processing**: Reduce concurrency to 1-2 for stability
- **High costs**: Use `--dry-run` to test before processing
- **Large batches**: Process in smaller chunks (50-100 images)
- **Memory issues**: Restart the process periodically for large batches

## License

MIT License - see LICENSE file for details.

## Contributing

Contributions are welcome! Please read the contributing guidelines and submit pull requests for any improvements.