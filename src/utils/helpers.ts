/**
 * Helper utilities for the bulk image descriptor tool
 */

import * as path from 'path';
import * as fs from 'fs-extra';
import { AppConfig, ImageFile, ProcessingStats } from '../types';

/**
 * File system utilities
 */
export const fileUtils = {
  /**
   * Check if a path is a valid directory
   */
  async isDirectory(dirPath: string): Promise<boolean> {
    try {
      const stats = await fs.stat(dirPath);
      return stats.isDirectory();
    } catch {
      return false;
    }
  },

  /**
   * Check if a path is a valid file
   */
  async isFile(filePath: string): Promise<boolean> {
    try {
      const stats = await fs.stat(filePath);
      return stats.isFile();
    } catch {
      return false;
    }
  },

  /**
   * Get file extension in lowercase
   */
  getExtension(filePath: string): string {
    return path.extname(filePath).toLowerCase();
  },

  /**
   * Get filename without extension
   */
  getBasename(filePath: string): string {
    return path.basename(filePath, path.extname(filePath));
  },

  /**
   * Ensure directory exists
   */
  async ensureDir(dirPath: string): Promise<void> {
    await fs.ensureDir(dirPath);
  },

  /**
   * Get file size in bytes
   */
  async getFileSize(filePath: string): Promise<number> {
    const stats = await fs.stat(filePath);
    return stats.size;
  },

  /**
   * Check if file exists
   */
  async exists(filePath: string): Promise<boolean> {
    return await fs.pathExists(filePath);
  },

  /**
   * Get relative path from base directory
   */
  getRelativePath(filePath: string, baseDir: string): string {
    return path.relative(baseDir, filePath);
  },

  /**
   * Normalize path separators
   */
  normalizePath(filePath: string): string {
    return path.normalize(filePath);
  },

  /**
   * Join paths safely
   */
  joinPath(...paths: string[]): string {
    return path.join(...paths);
  },

  /**
   * Resolve absolute path
   */
  resolvePath(filePath: string): string {
    return path.resolve(filePath);
  },
};

/**
 * String utilities
 */
export const stringUtils = {
  /**
   * Truncate string to specified length
   */
  truncate(str: string, length: number, suffix: string = '...'): string {
    if (str.length <= length) {
      return str;
    }
    return str.substring(0, length - suffix.length) + suffix;
  },

  /**
   * Capitalize first letter
   */
  capitalize(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1);
  },

  /**
   * Convert to kebab-case
   */
  kebabCase(str: string): string {
    return str
      .replace(/([a-z])([A-Z])/g, '$1-$2')
      .replace(/[\s_]+/g, '-')
      .toLowerCase();
  },

  /**
   * Convert to camelCase
   */
  camelCase(str: string): string {
    return str
      .replace(/[-_\s]+(.)?/g, (_, char) => char ? char.toUpperCase() : '')
      .replace(/^[A-Z]/, char => char.toLowerCase());
  },

  /**
   * Remove special characters
   */
  sanitize(str: string): string {
    return str.replace(/[^a-zA-Z0-9\s-_]/g, '');
  },

  /**
   * Count words in string
   */
  wordCount(str: string): number {
    return str.trim().split(/\s+/).filter(word => word.length > 0).length;
  },

  /**
   * Extract first N words
   */
  firstWords(str: string, count: number): string {
    return str.trim().split(/\s+/).slice(0, count).join(' ');
  },

  /**
   * Clean whitespace
   */
  cleanWhitespace(str: string): string {
    return str.replace(/\s+/g, ' ').trim();
  },
};

/**
 * Array utilities
 */
export const arrayUtils = {
  /**
   * Chunk array into smaller arrays
   */
  chunk<T>(array: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size));
    }
    return chunks;
  },

  /**
   * Remove duplicates from array
   */
  unique<T>(array: T[]): T[] {
    return [...new Set(array)];
  },

  /**
   * Shuffle array
   */
  shuffle<T>(array: T[]): T[] {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  },

  /**
   * Group array by key
   */
  groupBy<T, K extends string | number>(array: T[], keyFn: (item: T) => K): Record<K, T[]> {
    return array.reduce((groups, item) => {
      const key = keyFn(item);
      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(item);
      return groups;
    }, {} as Record<K, T[]>);
  },

  /**
   * Sort array by multiple criteria
   */
  sortBy<T>(array: T[], ...sortFns: Array<(item: T) => any>): T[] {
    return [...array].sort((a, b) => {
      for (const sortFn of sortFns) {
        const aVal = sortFn(a);
        const bVal = sortFn(b);
        if (aVal < bVal) return -1;
        if (aVal > bVal) return 1;
      }
      return 0;
    });
  },
};

/**
 * Time utilities
 */
export const timeUtils = {
  /**
   * Sleep for specified milliseconds
   */
  sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  },

  /**
   * Get current timestamp
   */
  now(): number {
    return Date.now();
  },

  /**
   * Format timestamp to readable string
   */
  formatTimestamp(timestamp: number): string {
    return new Date(timestamp).toISOString().replace('T', ' ').slice(0, 19);
  },

  /**
   * Get elapsed time in human readable format
   */
  elapsed(startTime: number): string {
    const ms = Date.now() - startTime;
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    if (ms < 3600000) return `${(ms / 60000).toFixed(1)}m`;
    return `${(ms / 3600000).toFixed(1)}h`;
  },

  /**
   * Create a timeout promise
   */
  timeout<T>(promise: Promise<T>, ms: number): Promise<T> {
    return Promise.race([
      promise,
      new Promise<never>((_, reject) => 
        setTimeout(() => reject(new Error(`Operation timed out after ${ms}ms`)), ms)
      )
    ]);
  },
};

/**
 * Validation utilities
 */
export const validationUtils = {
  /**
   * Check if string is valid URL
   */
  isValidUrl(str: string): boolean {
    try {
      new URL(str);
      return true;
    } catch {
      return false;
    }
  },

  /**
   * Check if string is valid email
   */
  isValidEmail(str: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(str);
  },

  /**
   * Check if string is valid file path
   */
  isValidPath(str: string): boolean {
    try {
      path.parse(str);
      return true;
    } catch {
      return false;
    }
  },

  /**
   * Check if number is in range
   */
  isInRange(num: number, min: number, max: number): boolean {
    return num >= min && num <= max;
  },

  /**
   * Check if string matches pattern
   */
  matchesPattern(str: string, pattern: string | RegExp): boolean {
    if (typeof pattern === 'string') {
      return str.includes(pattern);
    }
    return pattern.test(str);
  },
};

/**
 * Configuration utilities
 */
export const configUtils = {
  /**
   * Merge configuration objects deeply
   */
  mergeConfig<T extends Record<string, any>>(base: T, override: Partial<T>): T {
    const result = { ...base };
    
    for (const key in override) {
      if (override[key] !== undefined) {
        if (typeof override[key] === 'object' && !Array.isArray(override[key]) && override[key] !== null) {
          result[key] = this.mergeConfig(result[key] || {} as any, override[key] as any) as any;
        } else {
          result[key] = override[key] as T[Extract<keyof T, string>];
        }
      }
    }
    
    return result;
  },

  /**
   * Validate configuration object
   */
  validateConfig(config: AppConfig): string[] {
    const errors: string[] = [];

    // Validate OpenAI config
    if (!config.openai?.apiKey) {
      errors.push('OpenAI API key is required');
    }
    if (!config.openai?.model) {
      errors.push('OpenAI model is required');
    }

    // Validate processing config
    if (config.processing?.concurrency && config.processing.concurrency < 1) {
      errors.push('Concurrency must be at least 1');
    }
    if (config.processing?.retryAttempts && config.processing.retryAttempts < 0) {
      errors.push('Retry attempts cannot be negative');
    }

    // Validate LoRA config
    if (!config.lora?.mode || !['style', 'character'].includes(config.lora.mode)) {
      errors.push('LoRA mode must be either "style" or "character"');
    }

    return errors;
  },

  /**
   * Get configuration summary
   */
  getConfigSummary(config: AppConfig): Record<string, any> {
    return {
      mode: config.lora.mode,
      model: config.openai.model,
      concurrency: config.processing.concurrency,
      inputDir: config.images.inputDir,
      supportedFormats: config.images.supportedFormats.length,
      maxSizeMB: config.images.maxSizeMB,
      retryAttempts: config.processing.retryAttempts,
      overwriteExisting: config.output.overwriteExisting,
    };
  },
};

/**
 * Statistics utilities
 */
export const statsUtils = {
  /**
   * Calculate processing statistics
   */
  calculateStats(images: ImageFile[], results: any[]): ProcessingStats {
    const total = images.length;
    const processed = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;
    const skipped = total - processed - failed;
    
    const processingTimes = results.map(r => r.processingTime || 0);
    const totalTime = processingTimes.reduce((sum, time) => sum + time, 0);
    const averageTime = total > 0 ? totalTime / total : 0;

    return {
      total,
      processed,
      failed,
      skipped,
      totalTime,
      averageTime,
    };
  },

  /**
   * Format statistics for display
   */
  formatStats(stats: ProcessingStats): Record<string, string> {
    return {
      'Total Images': stats.total.toString(),
      'Processed': `${stats.processed} (${((stats.processed / stats.total) * 100).toFixed(1)}%)`,
      'Failed': `${stats.failed} (${((stats.failed / stats.total) * 100).toFixed(1)}%)`,
      'Skipped': `${stats.skipped} (${((stats.skipped / stats.total) * 100).toFixed(1)}%)`,
      'Total Time': timeUtils.elapsed(Date.now() - stats.totalTime),
      'Average Time': `${(stats.averageTime / 1000).toFixed(2)}s per image`,
    };
  },

  /**
   * Calculate success rate
   */
  getSuccessRate(stats: ProcessingStats): number {
    return stats.total > 0 ? (stats.processed / stats.total) * 100 : 0;
  },

  /**
   * Get processing speed (images per minute)
   */
  getProcessingSpeed(stats: ProcessingStats): number {
    const timeInMinutes = stats.totalTime / (1000 * 60);
    return timeInMinutes > 0 ? stats.processed / timeInMinutes : 0;
  },
};

/**
 * Error handling utilities
 */
export const errorUtils = {
  /**
   * Check if error is retryable
   */
  isRetryableError(error: Error): boolean {
    const retryableMessages = [
      'timeout',
      'network',
      'connection',
      'rate limit',
      'server error',
      '5',
    ];
    
    const message = error.message.toLowerCase();
    return retryableMessages.some(msg => message.includes(msg));
  },

  /**
   * Extract error message safely
   */
  getErrorMessage(error: unknown): string {
    if (error instanceof Error) {
      return error.message;
    }
    if (typeof error === 'string') {
      return error;
    }
    return 'Unknown error occurred';
  },

  /**
   * Create error summary
   */
  createErrorSummary(errors: Array<{ image: ImageFile; error: string }>): Record<string, number> {
    const summary: Record<string, number> = {};
    
    for (const { error } of errors) {
      const key = this.categorizeError(error);
      summary[key] = (summary[key] || 0) + 1;
    }
    
    return summary;
  },

  /**
   * Categorize error by type
   */
  categorizeError(error: string): string {
    const errorLower = error.toLowerCase();
    
    if (errorLower.includes('api') || errorLower.includes('openai')) {
      return 'API Errors';
    }
    if (errorLower.includes('file') || errorLower.includes('read') || errorLower.includes('write')) {
      return 'File System Errors';
    }
    if (errorLower.includes('network') || errorLower.includes('timeout') || errorLower.includes('connection')) {
      return 'Network Errors';
    }
    if (errorLower.includes('validation') || errorLower.includes('invalid')) {
      return 'Validation Errors';
    }
    
    return 'Other Errors';
  },
};

/**
 * Export all utilities
 */
export const utils = {
  file: fileUtils,
  string: stringUtils,
  array: arrayUtils,
  time: timeUtils,
  validation: validationUtils,
  config: configUtils,
  stats: statsUtils,
  error: errorUtils,
};

export default utils;