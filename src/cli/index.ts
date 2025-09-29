#!/usr/bin/env node

/**
 * CLI interface for the bulk image descriptor tool
 */

import { Command } from 'commander';
import chalk from 'chalk';
import * as path from 'path';
import { ConfigManager } from '../config';
import { BatchProcessor } from '../services/batchProcessor';
import { ImageProcessor } from '../services/imageProcessor';
import { OpenAIService } from '../services/openai';
import { logger } from '../utils/logger';
import { errorUtils, fileUtils, configUtils, statsUtils, stringUtils, timeUtils } from '../utils/helpers';
import { CLIOptions, AppConfig, ProcessingStats } from '../types';

const program = new Command();

/**
 * CLI Application class
 */
class CLIApp {
  private configManager: ConfigManager;
  private config: AppConfig | null = null;
  private batchProcessor: BatchProcessor | null = null;

  constructor() {
    this.configManager = new ConfigManager();
  }

  /**
   * Initialize the application
   */
  async initialize(options: CLIOptions = {}): Promise<void> {
    try {
      // Configure logger based on CLI options
      if (options.verbose) {
        logger.setVerbose(true);
        logger.debug('Verbose mode enabled');
      }
      if (options.quiet) {
        logger.setQuiet(true);
      }
      
      logger.debug('Starting application initialization...');
      
      // Load configuration
      this.config = await this.configManager.load();
      logger.debug('Configuration loaded successfully');
      
      // Initialize services
      const openaiService = new OpenAIService(this.config);
      const imageProcessor = new ImageProcessor(this.config);
      this.batchProcessor = new BatchProcessor(this.config);
      
      logger.debug('Services initialized successfully');
      logger.info('Application initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize application:', errorUtils.getErrorMessage(error));
      if (options.verbose && error instanceof Error) {
        logger.debug('Stack trace:', error.stack);
      }
      process.exit(1);
    }
  }

  /**
   * Process images command
   */
  async processImages(options: CLIOptions): Promise<void> {
    const overallStartTime = Date.now();
    logger.info('Starting image processing workflow');
    logger.debug(`CLI options: ${JSON.stringify(options)}`);
    
    if (!this.config || !this.batchProcessor) {
      logger.error('Application not initialized - missing config or batch processor');
      throw new Error('Application not initialized');
    }

    try {
      // Override config with CLI options
      logger.debug('Merging configuration with CLI options...');
      const configMergeStart = Date.now();
      const runtimeConfig = this.mergeConfigWithOptions(this.config, options);
      const configMergeTime = Date.now() - configMergeStart;
      logger.debug(`Configuration merged in ${configMergeTime}ms`);
      
      // Validate input directory
      logger.debug('Validating input directory...');
      const dirValidationStart = Date.now();
      const inputDir = path.resolve(runtimeConfig.images.inputDir);
      logger.debug(`Resolved input directory: ${inputDir}`);
      
      if (!(await fileUtils.isDirectory(inputDir))) {
        logger.error(`Input directory validation failed: ${inputDir}`);
        throw new Error(`Input directory does not exist: ${inputDir}`);
      }
      const dirValidationTime = Date.now() - dirValidationStart;
      logger.debug(`Directory validation completed in ${dirValidationTime}ms`);

      // Display configuration summary
      this.displayConfigSummary(runtimeConfig);

      // Scan for images
      logger.info('Scanning for images...');
      const scanStart = Date.now();
      const imageProcessor = new ImageProcessor(runtimeConfig);
      const images = await imageProcessor.scanImages();
      const scanTime = Date.now() - scanStart;
      logger.info(`Image scanning completed in ${scanTime}ms - found ${images.length} images`);
      
      if (images.length === 0) {
        logger.warn('No images found to process');
        return;
      }

      logger.info(`Found ${images.length} images to process`);

      // Display processing estimate
      logger.debug('Displaying processing estimate...');
      this.displayProcessingEstimate(images.length, runtimeConfig);
      
      // Process images
      logger.info(`Starting batch processing of ${images.length} images...`);
      const processingStartTime = Date.now();
      const stats = await this.batchProcessor.processImages(images);
      const processingTime = Date.now() - processingStartTime;
      
      // Display results
      logger.info(`Batch processing completed in ${processingTime}ms`);
      const endTime = Date.now();
      const totalWorkflowTime = endTime - overallStartTime;
      stats.totalTime = processingTime;
      
      logger.info(`Total workflow time: ${totalWorkflowTime}ms (scan: ${scanTime}ms, processing: ${processingTime}ms)`);
      logger.info(`Processing statistics: ${stats.processed} processed, ${stats.failed} failed, ${stats.skipped} skipped`);
      
      this.displayResults(stats, []);
      
    } catch (error) {
      const totalErrorTime = Date.now() - overallStartTime;
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error(`Image processing workflow failed after ${totalErrorTime}ms: ${errorMessage}`);
      if (error instanceof Error && error.stack) {
        logger.debug(`Error stack trace: ${error.stack}`);
      }
      logger.error('Processing failed:', errorUtils.getErrorMessage(error));
      process.exit(1);
    }
  }

  /**
   * Initialize project command
   */
  async initProject(options: { force?: boolean }): Promise<void> {
    try {
      logger.info('Initializing project...');
      
      // Create default configuration files
      await ConfigManager.createDefaultConfig('./config.json');
      await ConfigManager.createDefaultEnv('./.env');
      
      // Create images directory
      const imagesDir = path.resolve('./images');
      await fileUtils.ensureDir(imagesDir);
      
      // Display success message
      console.log(chalk.green('\n✅ Project initialized successfully!\n'));
      console.log(chalk.blue('📝 Created config.json with default settings'));
      console.log(chalk.blue('🔑 Created .env file - please add your OpenAI API key'));
      console.log(chalk.blue('📁 Created ./images directory for your images'));
      
      console.log(chalk.yellow('\n⚠️  Next steps:'));
      console.log('1. Add your OpenAI API key to the .env file');
      console.log('2. Place your images in the ./images directory');
      console.log('3. Customize config.json for your LoRA training needs');
      console.log('4. Run: npm start process\n');
      
    } catch (error) {
      logger.error('Failed to initialize project:', errorUtils.getErrorMessage(error));
      process.exit(1);
    }
  }

  /**
   * Validate configuration command
   */
  async validateConfig(options: CLIOptions = {}): Promise<void> {
    try {
      logger.info('Validating configuration...');
      
      const config = await this.configManager.load();
      const errors = configUtils.validateConfig(config);
      
      if (errors.length === 0) {
        console.log(chalk.green('✅ Configuration is valid'));
        
        // Test OpenAI connection
        const openaiService = new OpenAIService(config);
        const isConnected = await openaiService.validateConnection();
        
        if (isConnected) {
          console.log(chalk.green('✅ OpenAI API connection successful'));
        } else {
          console.log(chalk.red('❌ OpenAI API connection failed'));
        }
        
        // Display configuration summary
        this.displayConfigSummary(config);
        
      } else {
        console.log(chalk.red('❌ Configuration validation failed:'));
        errors.forEach(error => {
          console.log(chalk.red(`  • ${error}`));
        });
        process.exit(1);
      }
      
    } catch (error) {
      logger.error('Configuration validation failed:', errorUtils.getErrorMessage(error));
      process.exit(1);
    }
  }

  /**
   * Display configuration summary
   */
  displayConfigSummary(config: AppConfig): void {
    const summary = configUtils.getConfigSummary(config);
    
    console.log(chalk.blue('\n📋 Configuration Summary:'));
    console.log(chalk.gray('─'.repeat(40)));
    
    Object.entries(summary).forEach(([key, value]) => {
      const label = stringUtils.capitalize(key.replace(/([A-Z])/g, ' $1'));
      console.log(`${chalk.cyan(label.padEnd(20))}: ${chalk.white(value)}`);
    });
    
    console.log(chalk.gray('─'.repeat(40)));
  }

  /**
   * Display processing estimates
   */
  private displayProcessingEstimate(imageCount: number, config: AppConfig): void {
    const estimates = {
      estimatedTime: imageCount * 2000, // 2 seconds per image estimate
      estimatedCost: imageCount * 0.001 // $0.001 per image estimate
    };
    console.log(chalk.blue('\n⏱️  Processing Estimates:'));
    console.log(chalk.gray('─'.repeat(30)));
    console.log(`${chalk.cyan('Estimated Time')}: ${chalk.white(timeUtils.elapsed(Date.now() - estimates.estimatedTime))}`);
    console.log(`${chalk.cyan('Estimated Cost')}: ${chalk.white(`$${estimates.estimatedCost.toFixed(4)}`)}`);
    console.log(chalk.gray('─'.repeat(30)));
  }

  /**
   * Display processing results
   */
  private displayResults(stats: ProcessingStats, results: any[]): void {
    console.log(chalk.green('\n🎉 Processing Complete!'));
    console.log(chalk.gray('═'.repeat(50)));
    
    const formattedStats = statsUtils.formatStats(stats);
    Object.entries(formattedStats).forEach(([key, value]) => {
      console.log(`${chalk.cyan(key.padEnd(15))}: ${chalk.white(value)}`);
    });
    
    const successRate = statsUtils.getSuccessRate(stats);
    const speedPerMin = statsUtils.getProcessingSpeed(stats);
    
    console.log(`${chalk.cyan('Success Rate'.padEnd(15))}: ${chalk.white(`${successRate.toFixed(1)}%`)}`);
    console.log(`${chalk.cyan('Speed'.padEnd(15))}: ${chalk.white(`${speedPerMin.toFixed(1)} images/min`)}`);
    
    // Display errors if any
    const errors = results.filter(r => !r.success);
    if (errors.length > 0) {
      console.log(chalk.red('\n❌ Errors encountered:'));
      const errorSummary = errorUtils.createErrorSummary(errors);
      Object.entries(errorSummary).forEach(([type, count]) => {
        console.log(`${chalk.red('  •')} ${type}: ${count}`);
      });
    }
    
    console.log(chalk.gray('═'.repeat(50)));
  }

  /**
   * Merge configuration with CLI options
   */
  private mergeConfigWithOptions(config: AppConfig, options: CLIOptions): AppConfig {
    const overrides: Partial<AppConfig> = {};
    
    if (options.input) {
      overrides.images = { ...config.images, inputDir: options.input };
    }
    
    if (options.concurrency) {
      overrides.processing = { ...config.processing, concurrency: options.concurrency };
    }
    
    if (options.mode) {
      overrides.lora = { ...config.lora, mode: options.mode };
    }
    
    if (options.mode) {
      overrides.lora = { ...config.lora, mode: options.mode as 'style' | 'character' };
    }
    
    if (options.force !== undefined) {
      overrides.output = { ...config.output, overwriteExisting: options.force };
    }
    
    return configUtils.mergeConfig(config, overrides);
  }

  /**
   * Get current configuration
   */
  async getConfig(): Promise<AppConfig> {
    return await this.configManager.getConfig();
  }

  /**
   * Confirm processing with user
   */
  private async confirmProcessing(): Promise<boolean> {
    // In a real CLI, you would use a library like 'inquirer' for interactive prompts
    // For now, we'll assume confirmation
    return true;
  }
}

/**
 * Setup CLI commands
 */
function setupCommands(): void {
  const app = new CLIApp();

  program
    .name('bulk-descriptor')
    .description('Bulk image description tool for LoRA training')
    .version('1.0.0');

  // Process command
  program
    .command('process')
    .description('Process images and generate descriptions')
    .option('-i, --input <path>', 'Input directory containing images', './images')
    .option('-c, --concurrency <number>', 'Number of concurrent requests', '3')
    .option('-m, --model <model>', 'OpenAI model to use')
    .option('--mode <mode>', 'LoRA training mode (style|character)')
    .option('--overwrite', 'Overwrite existing description files')
    .option('--no-overwrite', 'Skip existing description files')
    .option('-f, --force', 'Skip confirmation prompts')
    .option('--dry-run', 'Show what would be processed without actually processing')
    .option('-v, --verbose', 'Enable verbose logging for debugging')
    .option('-q, --quiet', 'Minimal output (errors only)')
    .action(async (options) => {
      await app.initialize(options);
      
      // Convert string numbers to integers
      if (options.concurrency) {
        options.concurrency = parseInt(options.concurrency, 10);
      }
      
      await app.processImages(options);
    });

  // Init command
  program
    .command('init')
    .description('Initialize a new project with default configuration')
    .option('-f, --force', 'Overwrite existing configuration files')
    .action(async (options) => {
      await app.initProject(options);
    });

  // Validate command
  program
    .command('validate')
    .description('Validate configuration and test API connection')
    .option('-v, --verbose', 'Enable verbose logging for debugging')
    .option('-q, --quiet', 'Minimal output (errors only)')
    .action(async (options) => {
      await app.validateConfig(options);
    });

  // Config command
  program
    .command('config')
    .description('Display current configuration')
    .option('-v, --verbose', 'Enable verbose logging for debugging')
    .option('-q, --quiet', 'Minimal output (errors only)')
    .action(async (options) => {
      await app.initialize(options);
      const config = await app.getConfig();
      app.displayConfigSummary(config);
    });

  // Status command
  program
    .command('status')
    .description('Show processing status and statistics')
    .option('-i, --input <path>', 'Input directory to analyze', './images')
    .option('-v, --verbose', 'Enable verbose logging for debugging')
    .option('-q, --quiet', 'Minimal output (errors only)')
    .action(async (options) => {
      await app.initialize(options);
      
      try {
        const config = await new ConfigManager().load();
        const imageProcessor = new ImageProcessor({
          ...config,
          images: { ...config.images, inputDir: options.input }
        });
        
        const images = await imageProcessor.scanImages();
        const existing = await imageProcessor.getExistingDescriptions(images);
        
        console.log(chalk.blue('\n📊 Project Status:'));
        console.log(chalk.gray('─'.repeat(30)));
        console.log(`${chalk.cyan('Total Images')}: ${chalk.white(images.length)}`);
        console.log(`${chalk.cyan('With Descriptions')}: ${chalk.white(existing.length)}`);
        console.log(`${chalk.cyan('Remaining')}: ${chalk.white(images.length - existing.length)}`);
        console.log(`${chalk.cyan('Progress')}: ${chalk.white(`${((existing.length / images.length) * 100).toFixed(1)}%`)}`);
        console.log(chalk.gray('─'.repeat(30)));
        
      } catch (error) {
        logger.error('Failed to get status:', errorUtils.getErrorMessage(error));
        process.exit(1);
      }
    });
}

/**
 * Main CLI entry point
 */
export async function main(): Promise<void> {
  try {
    setupCommands();
    await program.parseAsync(process.argv);
  } catch (error) {
    logger.error('CLI error:', errorUtils.getErrorMessage(error));
    process.exit(1);
  }
}

// Run CLI if this file is executed directly
if (require.main === module) {
  main().catch(error => {
    console.error(chalk.red('Fatal error:'), error);
    process.exit(1);
  });
}

export { CLIApp };
export default main;