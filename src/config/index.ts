/**
 * Configuration manager for loading and validating application settings
 */

import * as fs from 'fs-extra';
import * as path from 'path';
import { config as dotenvConfig } from 'dotenv';
import { AppConfig, ConfigurationError } from '../types';
import { logger } from '../utils/logger';

/**
 * Default configuration values
 */
const DEFAULT_CONFIG: Partial<AppConfig> = {
  openai: {
    model: 'gpt-4-vision-preview',
    maxTokens: 500,
    temperature: 0.7,
    apiKey: '', // Will be loaded from .env
  },
  images: {
    inputDir: './images',
    supportedFormats: ['.jpg', '.jpeg', '.png', '.webp', '.gif'],
    maxSizeMB: 20,
  },
  processing: {
    concurrency: 3,
    retryAttempts: 3,
    retryDelay: 1000,
    timeout: 30000,
  },
  lora: {
    mode: 'style',
    masterPrompt: 'Describe this image in detail for training a LoRA model.',
  },
  output: {
    overwriteExisting: false,
    includeMetadata: false,
  },
};

/**
 * Configuration manager class
 */
export class ConfigManager {
  private config: AppConfig;
  private configPath: string;

  constructor(configPath: string = './config.json') {
    this.configPath = path.resolve(configPath);
    this.config = {} as AppConfig;
  }

  /**
   * Load configuration from files
   */
  async load(): Promise<AppConfig> {
    logger.debug('Starting configuration loading process');
    logger.debug(`Config file path: ${this.configPath}`);
    
    try {
      // Load environment variables
      logger.debug('Loading environment variables...');
      this.loadEnvironment();
      logger.debug('Environment variables loaded successfully');

      // Load configuration file
      logger.debug('Loading configuration file...');
      const fileConfig = await this.loadConfigFile();
      logger.debug(`Configuration file loaded: ${JSON.stringify(fileConfig, null, 2)}`);

      // Merge configurations
      logger.debug('Merging configurations...');
      this.config = this.mergeConfigs(DEFAULT_CONFIG, fileConfig);
      logger.debug(`Merged configuration: ${JSON.stringify({
        openai: { ...this.config.openai, apiKey: this.config.openai?.apiKey ? '[REDACTED]' : 'NOT_SET' },
        images: this.config.images,
        processing: this.config.processing,
        lora: this.config.lora,
        output: this.config.output
      }, null, 2)}`);

      // Validate configuration
      logger.debug('Validating configuration...');
      this.validateConfig();
      logger.debug('Configuration validation completed successfully');

      logger.info('Configuration loaded and validated successfully');
      return this.config;
    } catch (error) {
      if (error instanceof ConfigurationError) {
        logger.error(`Configuration error: ${error.message}`);
        throw error;
      }
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error(`Failed to load configuration: ${errorMessage}`);
      if (error instanceof Error && error.stack) {
        logger.debug(`Configuration loading error stack trace: ${error.stack}`);
      }
      throw new ConfigurationError(`Failed to load configuration: ${errorMessage}`);
    }
  }

  /**
   * Get current configuration
   */
  getConfig(): AppConfig {
    return this.config;
  }

  /**
   * Update configuration with CLI options
   */
  updateWithCLIOptions(options: any): void {
    if (options.mode) {
      this.config.lora.mode = options.mode;
    }
    if (options.input) {
      this.config.images.inputDir = options.input;
    }
    if (options.concurrency) {
      this.config.processing.concurrency = options.concurrency;
    }
    if (options.force) {
      this.config.output.overwriteExisting = true;
    }
  }

  /**
   * Load environment variables
   */
  private loadEnvironment(): void {
    // Try to load .env file
    const envPath = path.resolve('.env');
    logger.debug(`Checking for .env file at: ${envPath}`);
    
    if (fs.existsSync(envPath)) {
      logger.debug('.env file found, loading environment variables');
      const result = dotenvConfig({ path: envPath });
      if (result.error) {
        logger.error(`Error loading .env file: ${result.error.message}`);
        throw new ConfigurationError(`Failed to load .env file: ${result.error.message}`);
      }
      logger.debug('.env file loaded successfully');
    } else {
      logger.warn('.env file not found, checking system environment variables');
    }

    // Check for required environment variables
    logger.debug('Validating required environment variables...');
    const apiKey = process.env.OPENAI_API_KEY;
    
    if (!apiKey) {
      logger.error('OPENAI_API_KEY environment variable is not set');
      logger.debug('Available environment variables:', Object.keys(process.env).filter(key => key.includes('OPENAI')));
      throw new ConfigurationError(
        'OPENAI_API_KEY environment variable is required. Please set it in your .env file.'
      );
    }
    
    logger.debug(`OPENAI_API_KEY found (length: ${apiKey.length} characters)`);
    logger.debug(`API key starts with: ${apiKey.substring(0, 7)}...`);
  }

  /**
   * Load configuration from JSON file
   */
  private async loadConfigFile(): Promise<Partial<AppConfig>> {
    logger.debug(`Checking for configuration file: ${this.configPath}`);
    
    if (!fs.existsSync(this.configPath)) {
      logger.warn(`Configuration file not found at ${this.configPath}. Using default configuration.`);
      return {};
    }

    try {
      logger.debug('Reading configuration file...');
      const configContent = await fs.readFile(this.configPath, 'utf-8');
      logger.debug(`Configuration file content length: ${configContent.length} characters`);
      
      logger.debug('Parsing JSON configuration...');
      const parsedConfig = JSON.parse(configContent);
      logger.debug('Configuration file parsed successfully');
      
      return parsedConfig;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error(`Failed to parse configuration file at ${this.configPath}: ${errorMessage}`);
      if (error instanceof Error && error.stack) {
        logger.debug(`Config file parsing error stack trace: ${error.stack}`);
      }
      throw new ConfigurationError(
        `Failed to parse configuration file at ${this.configPath}: ${errorMessage}`
      );
    }
  }

  /**
   * Merge multiple configuration objects
   */
  private mergeConfigs(...configs: Partial<AppConfig>[]): AppConfig {
    const merged = {} as AppConfig;

    for (const config of configs) {
      if (config.openai) {
        merged.openai = { ...merged.openai, ...config.openai };
      }
      if (config.images) {
        merged.images = { ...merged.images, ...config.images };
      }
      if (config.processing) {
        merged.processing = { ...merged.processing, ...config.processing };
      }
      if (config.lora) {
        merged.lora = { ...merged.lora, ...config.lora };
      }
      if (config.output) {
        merged.output = { ...merged.output, ...config.output };
      }
    }

    // Set OpenAI API key from environment
    if (merged.openai) {
      merged.openai.apiKey = process.env.OPENAI_API_KEY || '';
    }

    return merged;
  }

  /**
   * Validate the configuration
   */
  private validateConfig(): void {
    logger.debug('Starting configuration validation...');
    
    if (!this.config) {
      logger.error('Configuration object is null or undefined');
      throw new ConfigurationError('Configuration not loaded');
    }
    logger.debug('Configuration object exists');

    // Validate OpenAI configuration
    logger.debug('Validating OpenAI configuration...');
    if (!this.config.openai?.apiKey) {
      logger.error('OpenAI API key is missing from configuration');
      logger.debug(`OpenAI config: ${JSON.stringify({ ...this.config.openai, apiKey: '[REDACTED]' })}`);
      throw new ConfigurationError('OpenAI API key is required');
    }
    logger.debug(`OpenAI API key is present (length: ${this.config.openai.apiKey.length})`);

    if (!this.config.openai?.model) {
      logger.error('OpenAI model is missing from configuration');
      logger.debug(`OpenAI config: ${JSON.stringify({ ...this.config.openai, apiKey: '[REDACTED]' })}`);
      throw new ConfigurationError('OpenAI model is required');
    }
    logger.debug(`OpenAI model configured: ${this.config.openai.model}`);

    // Validate LoRA mode configuration
    logger.debug('Validating LoRA configuration...');
    if (this.config.lora?.mode) {
      logger.debug(`LoRA mode is configured: ${this.config.lora.mode}`);
      if (!this.config.lora?.masterPrompt) {
        logger.error('Master prompt is missing but LoRA mode is configured');
        logger.debug(`LoRA config: ${JSON.stringify(this.config.lora)}`);
        throw new ConfigurationError('Master prompt is required when LoRA mode is configured');
      }
      logger.debug(`LoRA master prompt configured (length: ${this.config.lora.masterPrompt.length})`);
    } else {
      logger.debug('LoRA mode is not configured');
    }

    // Validate processing configuration
    logger.debug('Validating processing configuration...');
    if (this.config.processing?.concurrency) {
      logger.debug(`Processing concurrency: ${this.config.processing.concurrency}`);
      if (this.config.processing.concurrency < 1) {
        logger.error(`Invalid processing concurrency: ${this.config.processing.concurrency}`);
        throw new ConfigurationError('Processing concurrency must be at least 1');
      }
    }
    
    // Log final validation summary
    logger.debug('Configuration validation completed successfully');
    logger.info(`Configuration summary: Model=${this.config.openai.model}, LoRA=${this.config.lora?.mode || 'not configured'}, Concurrency=${this.config.processing?.concurrency || 'default'}`);
  }

  /**
   * Create a default configuration file
   */
  static async createDefaultConfig(configPath: string = './config.json'): Promise<void> {
    const defaultConfig = {
      openai: {
        model: 'gpt-4-vision-preview',
        maxTokens: 500,
        temperature: 0.7
      },
      images: {
        inputDir: './images',
        supportedFormats: ['.jpg', '.jpeg', '.png', '.webp', '.gif'],
        maxSizeMB: 20
      },
      processing: {
        concurrency: 3,
        retryAttempts: 3,
        retryDelay: 1000,
        timeout: 30000
      },
      lora: {
        mode: 'style',
        masterPrompt: 'Describe this image in detail for training a LoRA model. Focus on the visual style, composition, lighting, colors, and artistic techniques used.',
        styleDescription: 'A distinctive artistic style characterized by [describe the style you want to train]',
        additionalInstructions: 'Be specific about visual elements that define this style.'
      },
      output: {
        overwriteExisting: false,
        includeMetadata: false
      }
    };

    await fs.writeFile(configPath, JSON.stringify(defaultConfig, null, 2));
  }

  /**
   * Create a default .env file
   */
  static async createDefaultEnv(envPath: string = './.env'): Promise<void> {
    const envContent = `# OpenAI API Configuration
# Get your API key from: https://platform.openai.com/api-keys
OPENAI_API_KEY=your_openai_api_key_here

# Optional: Set custom OpenAI base URL (for proxies or alternative endpoints)
# OPENAI_BASE_URL=https://api.openai.com/v1
`;

    await fs.writeFile(envPath, envContent);
  }
}

/**
 * Export a singleton instance
 */
export const configManager = new ConfigManager();

/**
 * Helper function to load configuration
 */
export async function loadConfig(configPath?: string): Promise<AppConfig> {
  const manager = configPath ? new ConfigManager(configPath) : configManager;
  return await manager.load();
}