/**
 * Batch processor for handling concurrent image description generation
 */

import { EventEmitter } from 'events';
import * as fs from 'fs-extra';
import * as path from 'path';
import { ImageFile, ProcessingStats, AppConfig, ProcessingResult } from '../types';
import { OpenAIService } from './openai';
import { ImageProcessor } from './imageProcessor';
import { logger } from '../utils/logger';

/**
 * Events emitted by the batch processor
 */
export interface BatchProcessorEvents {
  'start': (total: number) => void;
  'progress': (result: ProcessingResult, completed: number, total: number) => void;
  'complete': (stats: ProcessingStats) => void;
  'error': (error: Error) => void;
}

/**
 * Batch processor for concurrent image processing
 */
export class BatchProcessor extends EventEmitter {
  private config: AppConfig;
  private openaiService: OpenAIService;
  private imageProcessor: ImageProcessor;
  private isProcessing: boolean = false;
  private shouldStop: boolean = false;

  constructor(config: AppConfig) {
    super();
    this.config = config;
    this.openaiService = new OpenAIService(config);
    this.imageProcessor = new ImageProcessor(config);
  }

  /**
   * Process images in batches with concurrency control
   */
  async processImages(
    images: ImageFile[],
    options: { dryRun?: boolean; skipExisting?: boolean } = {}
  ): Promise<ProcessingStats> {
    if (this.isProcessing) {
      throw new Error('Batch processor is already running');
    }

    this.isProcessing = true;
    this.shouldStop = false;
    
    const overallStartTime = Date.now();
    logger.info(`Starting batch processing of ${images.length} images`);
    logger.debug(`Processing options: ${JSON.stringify(options)}`);
    logger.debug(`Concurrency limit: ${this.config.processing?.concurrency || 'default'}`);

    try {
      // Filter images based on options
      logger.debug('Filtering images based on processing options...');
      const filterStart = Date.now();
      const filteredImages = options.skipExisting
        ? images.filter(img => {
            const descriptionPath = this.getDescriptionPath(img);
            const exists = fs.existsSync(descriptionPath);
            if (exists) {
              logger.debug(`Skipping ${img.name} - description already exists`);
              stats.skipped++;
            }
            return !exists;
          })
        : images;
      const filterTime = Date.now() - filterStart;

      // Initialize stats
      const stats: ProcessingStats = {
        total: images.length,
        processed: 0,
        failed: 0,
        skipped: 0,
        totalTime: 0,
        averageTime: 0,
      };
      
      logger.debug(`Image filtering completed in ${filterTime}ms - ${filteredImages.length} images to process, ${stats.skipped} skipped`);

      if (filteredImages.length === 0) {
        logger.info('All images already have descriptions, nothing to process');
        this.emit('complete', stats);
        return stats;
      }

      this.emit('start', filteredImages.length);

      const processingStartTime = Date.now();
      const results: ProcessingResult[] = [];
      let lastProgressTime = Date.now();
      let processedCount = 0;

      logger.info(`Beginning concurrent processing of ${filteredImages.length} images...`);

      // Process images with concurrency control
      await this.processConcurrently(filteredImages, async (image, index) => {
        if (this.shouldStop) {
          logger.debug(`Processing stopped for ${image.name}`);
          return;
        }

        const imageStartTime = Date.now();
        logger.debug(`Processing image ${index + 1}/${filteredImages.length}: ${image.name}`);
        
        const result = await this.processImage(image, options.dryRun || false);
        const imageProcessingTime = Date.now() - imageStartTime;
        
        results.push(result);
        processedCount++;

        // Update stats
        if (result.success) {
          stats.processed++;
          logger.debug(`Successfully processed ${image.name} in ${imageProcessingTime}ms`);
        } else {
          stats.failed++;
          logger.error(`Failed to process ${image.name} after ${imageProcessingTime}ms: ${result.error}`);
        }

        // Progress logging every 10 images or every 5 seconds
        const now = Date.now();
        if (processedCount % 10 === 0 || now - lastProgressTime > 5000) {
          const progressPercent = ((processedCount / filteredImages.length) * 100).toFixed(1);
          const elapsedTime = now - processingStartTime;
          const avgTimePerImage = elapsedTime / processedCount;
          const estimatedTimeRemaining = (filteredImages.length - processedCount) * avgTimePerImage;
          
          logger.info(`Progress: ${processedCount}/${filteredImages.length} (${progressPercent}%) - ` +
                     `${stats.processed} processed, ${stats.failed} failed - ` +
                     `ETA: ${Math.round(estimatedTimeRemaining / 1000)}s`);
          lastProgressTime = now;
        }

        // Emit progress
        this.emit('progress', result, stats.processed + stats.failed, filteredImages.length);
      });

      // Calculate final stats
      const processingTime = Date.now() - processingStartTime;
      const totalTime = Date.now() - overallStartTime;
      stats.totalTime = totalTime;
      stats.averageTime = filteredImages.length > 0 ? processingTime / filteredImages.length : 0;
      
      logger.info(`Batch processing completed: ${stats.processed} processed, ${stats.failed} failed`);
      logger.info(`Timing: Total=${totalTime}ms, Processing=${processingTime}ms, Filter=${filterTime}ms`);
      logger.debug(`Average processing time: ${stats.averageTime.toFixed(2)}ms per image`);
      logger.debug(`Processing rate: ${((stats.processed / (processingTime / 1000)) * 60).toFixed(1)} images/minute`);

      this.emit('complete', stats);
      return stats;
    } catch (error) {
      const errorTime = Date.now() - overallStartTime;
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error(`Batch processing failed after ${errorTime}ms: ${errorMessage}`);
      
      if (error instanceof Error && error.stack) {
        logger.debug(`Batch processing error stack trace: ${error.stack}`);
      }
      
      this.emit('error', error instanceof Error ? error : new Error(String(error)));
      throw error;
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Process a single image
   */
  private async processImage(imageFile: ImageFile, dryRun: boolean = false): Promise<ProcessingResult> {
    const startTime = Date.now();
    logger.debug(`Starting processing of ${imageFile.name} (${imageFile.size} bytes)`);
    
    try {
      // Check if description already exists
      const descriptionPath = this.getDescriptionPath(imageFile);
      logger.debug(`Description path: ${descriptionPath}`);
      
      if (fs.existsSync(descriptionPath) && !this.config.output.overwriteExisting) {
        logger.debug(`Skipping ${imageFile.name} - description already exists and overwrite is disabled`);
        return {
          image: imageFile,
          success: true,
          processingTime: Date.now() - startTime,
          retryAttempts: 0
        };
      }
      
      if (dryRun) {
        logger.debug(`Dry run mode - would process ${imageFile.name}`);
        return {
          image: imageFile,
          success: true,
          processingTime: Date.now() - startTime,
          retryAttempts: 0
        };
      }

      // Generate description
      logger.debug(`Calling OpenAI service for ${imageFile.name}`);
      const response = await this.openaiService.describeImage(imageFile);
      
      logger.debug(`Received description for ${imageFile.name} (${response.description.length} chars)`);
      
      // Write description to file
      logger.debug(`Writing description to ${descriptionPath}`);
      await fs.promises.writeFile(descriptionPath, response.description, 'utf8');
      
      const processingTime = Date.now() - startTime;
      logger.debug(`Successfully processed ${imageFile.name} in ${processingTime}ms`);
      
      return {
        image: imageFile,
        success: true,
        description: response.description,
        processingTime: processingTime,
        retryAttempts: 0
      };
    } catch (error) {
      const processingTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : String(error);
      
      logger.error(`Failed to process ${imageFile.name} after ${processingTime}ms: ${errorMessage}`);
      
      if (error instanceof Error && error.stack) {
        logger.debug(`Stack trace for ${imageFile.name}: ${error.stack}`);
      }
      
      return {
        image: imageFile,
        success: false,
        error: errorMessage,
        processingTime: processingTime,
        retryAttempts: 0
      };
    }
  }

  /**
   * Process images with controlled concurrency
   */
  private async processConcurrently(images: ImageFile[], processFunction: (image: ImageFile, index: number) => Promise<void>): Promise<void> {
    logger.debug(`Starting concurrent processing with concurrency limit: ${this.config.processing.concurrency}`);
    
    const semaphore = new Array(this.config.processing.concurrency).fill(null);
    const promises: Promise<void>[] = [];

    for (let i = 0; i < images.length; i++) {
      const promise = this.processWithSemaphore(images[i], i, semaphore, processFunction);
      promises.push(promise);
    }

    logger.debug(`Waiting for ${promises.length} concurrent tasks to complete`);
    await Promise.all(promises);
    logger.debug('All concurrent tasks completed');
  }

  /**
   * Process with semaphore for concurrency control
   */
  private async processWithSemaphore(
    image: ImageFile,
    index: number,
    semaphore: any[],
    processFunction: (image: ImageFile, index: number) => Promise<void>
  ): Promise<void> {
    // Wait for available slot
    await new Promise<void>((resolve) => {
      const checkSlot = () => {
        const availableIndex = semaphore.findIndex(slot => slot === null);
        if (availableIndex !== -1) {
          semaphore[availableIndex] = true;
          resolve();
        } else {
          setTimeout(checkSlot, 10);
        }
      };
      checkSlot();
    });

    try {
      await processFunction(image, index);
    } finally {
      // Release semaphore slot
      const usedIndex = semaphore.findIndex(slot => slot === true);
      if (usedIndex !== -1) {
        semaphore[usedIndex] = null;
      }
    }
  }

  /**
   * Check if a promise is resolved
   */
  private async isPromiseResolved(promise: Promise<void>): Promise<boolean> {
    try {
      await Promise.race([
        promise,
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 0))
      ]);
      return true;
    } catch {
      const results = await Promise.allSettled([promise]);
      return results[0].status === 'fulfilled';
    }
  }

  /**
   * Stop processing
   */
  stop(): void {
    logger.info('Stopping batch processor...');
    this.shouldStop = true;
  }

  /**
   * Get the description file path for an image
   */
  private getDescriptionPath(image: ImageFile): string {
    const ext = path.extname(image.name);
    const baseName = path.basename(image.name, ext);
    const dir = path.dirname(image.path);
    return path.join(dir, `${baseName}.txt`);
  }

  /**
   * Check if processor is currently running
   */
  isRunning(): boolean {
    return this.isProcessing;
  }

  /**
   * Estimate processing time and cost
   */
  async estimateProcessing(images: ImageFile[]): Promise<{
    estimatedTime: number;
    estimatedCost: number;
    totalTokens: number;
  }> {
    let totalTokens = 0;
    const prompt = this.buildEstimationPrompt();

    for (const image of images) {
      const tokens = this.openaiService.estimateTokenUsage(image, prompt);
      totalTokens += tokens;
    }

    // Estimate time based on concurrency and average processing time
    const averageTimePerImage = 3000; // 3 seconds average
    const estimatedTime = Math.ceil((images.length * averageTimePerImage) / this.config.processing.concurrency);

    // Estimate cost
    const estimatedCost = this.openaiService.estimateCost(totalTokens);

    return {
      estimatedTime,
      estimatedCost,
      totalTokens,
    };
  }

  /**
   * Build prompt for estimation
   */
  private buildEstimationPrompt(): string {
    const { lora } = this.config;
    let prompt = lora.masterPrompt;

    if (lora.mode === 'style' && lora.styleDescription) {
      prompt += `\n\nStyle Context: ${lora.styleDescription}`;
    } else if (lora.mode === 'character' && lora.characterDescription) {
      prompt += `\n\nCharacter Context: ${lora.characterDescription}`;
    }

    if (lora.additionalInstructions) {
      prompt += `\n\nAdditional Instructions: ${lora.additionalInstructions}`;
    }

    return prompt;
  }

  /**
   * Validate OpenAI connection before processing
   */
  async validateConnection(): Promise<boolean> {
    try {
      return await this.openaiService.testConnection();
    } catch (error) {
      return false;
    }
  }

  /**
   * Get processing queue status
   */
  getQueueStatus(): {
    isProcessing: boolean;
    shouldStop: boolean;
  } {
    return {
      isProcessing: this.isProcessing,
      shouldStop: this.shouldStop,
    };
  }

  /**
   * Process images with progress callback
   */
  async processWithProgress(
    images: ImageFile[],
    progressCallback: (completed: number, total: number, result?: ProcessingResult) => void,
    options: { dryRun?: boolean; skipExisting?: boolean } = {}
  ): Promise<ProcessingStats> {
    // Set up progress listener
    this.on('progress', (result, completed, total) => {
      progressCallback(completed, total, result);
    });

    try {
      return await this.processImages(images, options);
    } finally {
      // Clean up listeners
      this.removeAllListeners('progress');
    }
  }
}

/**
 * Typed event emitter for batch processor
 */
export interface BatchProcessor {
  on<K extends keyof BatchProcessorEvents>(event: K, listener: BatchProcessorEvents[K]): this;
  emit<K extends keyof BatchProcessorEvents>(event: K, ...args: Parameters<BatchProcessorEvents[K]>): boolean;
}