# Bulk Image Descriptor for LoRA Training - Product Requirements Document

## 1. Product Overview
A production-ready bulk image description tool designed specifically for training Style LoRA and Character LoRA models using OpenAI's vision capabilities.
- Automates the generation of high-quality image descriptions for machine learning training datasets, eliminating manual captioning work.
- Targets AI researchers, artists, and developers working with LoRA (Low-Rank Adaptation) training workflows.
- Provides configurable description styles optimized for different LoRA training scenarios with seamless integration into existing training pipelines.

## 2. Core Features

### 2.1 User Roles
No role distinction is necessary - this is a command-line tool for technical users.

### 2.2 Feature Module
Our bulk image descriptor consists of the following main components:
1. **Configuration Management**: centralized config file, environment variable handling, training mode selection.
2. **Image Processing Engine**: batch image processing, file validation, progress tracking.
3. **OpenAI Integration**: vision API calls, prompt management, error handling and retries.
4. **Output Generation**: text file creation, naming convention compliance, batch operations.

### 2.3 Page Details
| Component | Module Name | Feature description |
|-----------|-------------|---------------------|
| Configuration Management | Config Parser | Load and validate configuration from JSON file with support for style/character training modes, master prompts, and OpenAI settings |
| Configuration Management | Environment Handler | Securely load OpenAI API key from .env file with validation and error reporting |
| Configuration Management | Mode Selector | Switch between style LoRA and character LoRA training modes with different prompt strategies |
| Image Processing Engine | File Scanner | Recursively scan ./images folder for supported image formats (jpg, png, webp, gif) |
| Image Processing Engine | Batch Processor | Process multiple images concurrently with configurable batch size and rate limiting |
| Image Processing Engine | Progress Tracker | Display real-time progress with processed/total counts, success/failure rates, and ETA |
| OpenAI Integration | Vision API Client | Send images to OpenAI GPT-4 Vision API with base64 encoding and proper error handling |
| OpenAI Integration | Prompt Manager | Apply master prompts and style descriptions based on training mode configuration |
| OpenAI Integration | Retry Logic | Implement exponential backoff for API failures, rate limiting, and network issues |
| Output Generation | Text File Writer | Generate .txt files with same basename as images following Kohya training conventions |
| Output Generation | Content Formatter | Format descriptions according to training requirements with optional metadata inclusion |
| Output Generation | Duplicate Handler | Skip existing descriptions or overwrite based on configuration settings |

## 3. Core Process
The main user workflow involves:
1. User places images in ./images folder
2. User configures training mode (style/character) and prompts in config.json
3. User sets OpenAI API key in .env file
4. User runs the bulk descriptor tool
5. Tool processes images in batches, calling OpenAI API for each
6. Tool generates corresponding .txt files with descriptions
7. User reviews generated descriptions and uses them for LoRA training

```mermaid
graph TD
  A[Place Images in ./images] --> B[Configure config.json]
  B --> C[Set API Key in .env]
  C --> D[Run Bulk Descriptor]
  D --> E[Process Images Batch]
  E --> F[Call OpenAI Vision API]
  F --> G[Generate .txt Files]
  G --> H[Review Descriptions]
  H --> I[Use for LoRA Training]
```

## 4. User Interface Design
### 4.1 Design Style
Command-line interface with:
- Primary colors: Terminal default (white/green text on black background)
- Progress indicators: ASCII progress bars with percentage completion
- Font: Monospace terminal fonts
- Layout style: Clean terminal output with structured logging
- Icons: ASCII symbols for status (✓ success, ✗ error, ⚠ warning)

### 4.2 Page Design Overview
| Component | Module Name | UI Elements |
|-----------|-------------|-------------|
| CLI Interface | Progress Display | ASCII progress bar, processed count, success/failure statistics, estimated time remaining |
| CLI Interface | Status Logging | Colored terminal output with timestamps, log levels (INFO, WARN, ERROR), and structured messages |
| CLI Interface | Error Reporting | Clear error messages with suggested solutions, API quota warnings, and file access issues |

### 4.3 Responsiveness
Not applicable - this is a command-line tool designed for desktop/server environments with terminal access.