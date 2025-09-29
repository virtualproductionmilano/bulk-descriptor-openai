@echo off
setlocal enabledelayedexpansion

echo ========================================
echo   Bulk Image Descriptor for LoRA
echo ========================================
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Node.js is not installed or not in PATH
    echo Please install Node.js 18.0.0 or higher from https://nodejs.org/
    pause
    exit /b 1
)

echo [1/5] Checking Node.js installation... OK

REM Check if node_modules exists
if not exist "node_modules" (
    echo [2/5] Installing dependencies...
    npm install
    if errorlevel 1 (
        echo ERROR: Failed to install dependencies
        pause
        exit /b 1
    )
    echo Dependencies installed successfully!
) else (
    echo [2/5] Dependencies already installed... OK
)

REM Check if .env file exists and has OPENAI_API_KEY
if not exist ".env" (
    echo.
    echo ERROR: .env file not found!
    echo Please create a .env file with your OpenAI API key:
    echo.
    echo OPENAI_API_KEY=your_openai_api_key_here
    echo.
    echo You can get your API key from: https://platform.openai.com/api-keys
    pause
    exit /b 1
)

REM Check if OPENAI_API_KEY is set in .env
findstr /C:"OPENAI_API_KEY=" ".env" >nul
if errorlevel 1 (
    echo.
    echo ERROR: OPENAI_API_KEY not found in .env file!
    echo Please add your OpenAI API key to the .env file:
    echo.
    echo OPENAI_API_KEY=your_openai_api_key_here
    echo.
    pause
    exit /b 1
)

REM Check if API key is not a placeholder
findstr /C:"OPENAI_API_KEY=your_openai_api_key_here" ".env" >nul
if not errorlevel 1 (
    echo.
    echo ERROR: Please replace the placeholder with your actual OpenAI API key!
    echo Edit the .env file and set your real API key.
    pause
    exit /b 1
)

echo [3/5] Environment configuration... OK

REM Build the project
echo [4/5] Building project...
npm run build
if errorlevel 1 (
    echo ERROR: Build failed
    pause
    exit /b 1
)
echo Build completed successfully!

REM Check if images directory exists
if not exist "images" (
    echo.
    echo WARNING: 'images' directory not found!
    echo Please create an 'images' directory and add your image files.
    echo Supported formats: .jpg, .jpeg, .png, .webp, .gif
    echo.
    pause
)

echo [5/5] Starting image description generation...
echo.
echo Available commands:
echo   process --verbose    - Process all images with detailed output
echo   validate --verbose   - Test configuration and API connection
echo   --help              - Show all available options
echo.
echo Starting with: process --verbose
echo.

REM Start the description generation
node dist/cli/index.js process --verbose

if errorlevel 1 (
    echo.
    echo ERROR: Description generation failed
    echo Try running: node dist/cli/index.js validate --verbose
    echo to test your configuration.
    pause
    exit /b 1
)

echo.
echo ========================================
echo   Description generation completed!
echo ========================================
echo Check the 'images' directory for .txt files with descriptions.
echo.
pause