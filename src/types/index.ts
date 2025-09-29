/**
 * Core types and interfaces for the bulk image descriptor tool
 */

export interface AppConfig {
  /** OpenAI API configuration */
  openai: {
    /** OpenAI API key (loaded from .env) */
    apiKey: string;
    /** OpenAI model to use for vision */
    model: string;
    /** Maximum tokens for response */
    maxTokens: number;
    /** Temperature for response generation */
    temperature: number;
  };
  
  /** Image processing configuration */
  images: {
    /** Input directory for images */
    inputDir: string;
    /** Supported image formats */
    supportedFormats: string[];
    /** Maximum image size in MB */
    maxSizeMB: number;
  };
  
  /** Processing configuration */
  processing: {
    /** Number of concurrent requests */
    concurrency: number;
    /** Retry attempts for failed requests */
    retryAttempts: number;
    /** Delay between retries in ms */
    retryDelay: number;
    /** Request timeout in ms */
    timeout: number;
  };
  
  /** LoRA training mode configuration */
  lora: {
    /** Training mode: 'style' or 'character' */
    mode: 'style' | 'character';
    /** Master prompt template */
    masterPrompt: string;
    /** Style description (for style mode) */
    styleDescription?: string;
    /** Character description (for character mode) */
    characterDescription?: string;
    /** Additional prompt instructions */
    additionalInstructions?: string;
  };
  
  /** Output configuration */
  output: {
    /** Whether to overwrite existing description files */
    overwriteExisting: boolean;
    /** Whether to include metadata in output */
    includeMetadata: boolean;
    /** Custom file naming pattern */
    fileNamingPattern?: string;
  };
}

export interface ImageFile {
  /** Full path to the image file */
  path: string;
  /** Filename without extension */
  name: string;
  /** File extension */
  extension: string;
  /** File size in bytes */
  size: number;
  /** Whether description file already exists */
  hasDescription: boolean;
  /** Path to the description file */
  descriptionPath: string;
}

export interface ProcessingResult {
  /** The image file that was processed */
  image: ImageFile;
  /** Whether processing was successful */
  success: boolean;
  /** Generated description (if successful) */
  description?: string;
  /** Error message (if failed) */
  error?: string;
  /** Processing time in milliseconds */
  processingTime: number;
  /** Number of retry attempts made */
  retryAttempts: number;
}

export interface ProcessingStats {
  /** Total number of images to process */
  total: number;
  /** Number of successfully processed images */
  processed: number;
  /** Number of failed images */
  failed: number;
  /** Number of skipped images (already have descriptions) */
  skipped: number;
  /** Total processing time in milliseconds */
  totalTime: number;
  /** Average processing time per image */
  averageTime: number;
}

export interface OpenAIVisionResponse {
  /** Generated description */
  description: string;
  /** Token usage information */
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

export interface CLIOptions {
  /** Path to config file */
  config?: string;
  /** Override LoRA mode */
  mode?: 'style' | 'character';
  /** Override input directory */
  input?: string;
  /** Override concurrency */
  concurrency?: number;
  /** Force overwrite existing descriptions */
  force?: boolean;
  /** Dry run mode (don't write files) */
  dryRun?: boolean;
  /** Verbose output */
  verbose?: boolean;
  /** Quiet mode (minimal output) */
  quiet?: boolean;
}

export interface LogLevel {
  ERROR: 'error';
  WARN: 'warn';
  INFO: 'info';
  DEBUG: 'debug';
}

export type LogLevelType = LogLevel[keyof LogLevel];

export interface Logger {
  error(message: string, ...args: any[]): void;
  warn(message: string, ...args: any[]): void;
  info(message: string, ...args: any[]): void;
  debug(message: string, ...args: any[]): void;
}

/**
 * Error types for better error handling
 */
export class ConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigurationError';
  }
}

export class ImageProcessingError extends Error {
  constructor(message: string, public readonly imagePath: string) {
    super(message);
    this.name = 'ImageProcessingError';
  }
}

export class OpenAIError extends Error {
  constructor(message: string, public readonly statusCode?: number) {
    super(message);
    this.name = 'OpenAIError';
  }
}

export class FileSystemError extends Error {
  constructor(message: string, public readonly path: string) {
    super(message);
    this.name = 'FileSystemError';
  }
}