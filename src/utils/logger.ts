/**
 * Logging utility for the bulk image descriptor tool
 */

import chalk from 'chalk';
import { Logger, LogLevelType } from '../types';

/**
 * Log levels in order of severity
 */
const LOG_LEVELS = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
} as const;

/**
 * Console logger implementation
 */
export class ConsoleLogger implements Logger {
  private level: LogLevelType;
  private quiet: boolean;
  private verbose: boolean;

  constructor(options: {
    level?: LogLevelType;
    quiet?: boolean;
    verbose?: boolean;
  } = {}) {
    this.level = options.level || 'info';
    this.quiet = options.quiet || false;
    this.verbose = options.verbose || false;

    // Adjust level based on flags
    if (this.quiet) {
      this.level = 'error';
    } else if (this.verbose) {
      this.level = 'debug';
    }
  }

  error(message: string, ...args: any[]): void {
    if (this.shouldLog('error')) {
      console.error(chalk.red('✗'), this.formatMessage('ERROR', message), ...args);
    }
  }

  warn(message: string, ...args: any[]): void {
    if (this.shouldLog('warn')) {
      console.warn(chalk.yellow('⚠'), this.formatMessage('WARN', message), ...args);
    }
  }

  info(message: string, ...args: any[]): void {
    if (this.shouldLog('info')) {
      console.info(chalk.blue('ℹ'), this.formatMessage('INFO', message), ...args);
    }
  }

  debug(message: string, ...args: any[]): void {
    if (this.shouldLog('debug')) {
      console.debug(chalk.gray('🔍'), this.formatMessage('DEBUG', message), ...args);
    }
  }

  /**
   * Log success messages
   */
  success(message: string, ...args: any[]): void {
    if (this.shouldLog('info')) {
      console.log(chalk.green('✓'), this.formatMessage('SUCCESS', message), ...args);
    }
  }

  /**
   * Log progress messages
   */
  progress(message: string, ...args: any[]): void {
    if (this.shouldLog('info')) {
      console.log(chalk.cyan('⏳'), this.formatMessage('PROGRESS', message), ...args);
    }
  }

  /**
   * Log configuration messages
   */
  config(message: string, ...args: any[]): void {
    if (this.shouldLog('info')) {
      console.log(chalk.magenta('⚙'), this.formatMessage('CONFIG', message), ...args);
    }
  }

  /**
   * Check if message should be logged based on current level
   */
  private shouldLog(level: LogLevelType): boolean {
    return LOG_LEVELS[level] <= LOG_LEVELS[this.level];
  }

  /**
   * Format log message with timestamp
   */
  private formatMessage(level: string, message: string): string {
    const timestamp = new Date().toISOString().replace('T', ' ').slice(0, 19);
    return `[${timestamp}] ${level}: ${message}`;
  }

  /**
   * Set log level
   */
  setLevel(level: LogLevelType): void {
    this.level = level;
  }

  /**
   * Get current log level
   */
  getLevel(): LogLevelType {
    return this.level;
  }

  /**
   * Enable/disable quiet mode
   */
  setQuiet(quiet: boolean): void {
    this.quiet = quiet;
    if (quiet) {
      this.level = 'error';
    }
  }

  /**
   * Enable/disable verbose mode
   */
  setVerbose(verbose: boolean): void {
    this.verbose = verbose;
    if (verbose) {
      this.level = 'debug';
    }
  }
}

/**
 * File logger implementation
 */
export class FileLogger implements Logger {
  private filePath: string;
  private level: LogLevelType;

  constructor(filePath: string, level: LogLevelType = 'info') {
    this.filePath = filePath;
    this.level = level;
  }

  error(message: string, ...args: any[]): void {
    if (this.shouldLog('error')) {
      this.writeToFile('ERROR', message, ...args);
    }
  }

  warn(message: string, ...args: any[]): void {
    if (this.shouldLog('warn')) {
      this.writeToFile('WARN', message, ...args);
    }
  }

  info(message: string, ...args: any[]): void {
    if (this.shouldLog('info')) {
      this.writeToFile('INFO', message, ...args);
    }
  }

  debug(message: string, ...args: any[]): void {
    if (this.shouldLog('debug')) {
      this.writeToFile('DEBUG', message, ...args);
    }
  }

  private shouldLog(level: LogLevelType): boolean {
    return LOG_LEVELS[level] <= LOG_LEVELS[this.level];
  }

  private writeToFile(level: string, message: string, ...args: any[]): void {
    const timestamp = new Date().toISOString();
    const formattedArgs = args.length > 0 ? ' ' + args.map(arg => 
      typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
    ).join(' ') : '';
    const logLine = `[${timestamp}] ${level}: ${message}${formattedArgs}\n`;
    
    // Note: In a production environment, you might want to use a proper file logging library
    // For now, we'll use a simple synchronous write
    try {
      require('fs').appendFileSync(this.filePath, logLine);
    } catch (error) {
      // Fallback to console if file write fails
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error('Failed to write to log file:', errorMessage);
    }
  }
}

/**
 * Combined logger that logs to both console and file
 */
export class CombinedLogger implements Logger {
  private consoleLogger: ConsoleLogger;
  private fileLogger?: FileLogger;

  constructor(options: {
    level?: LogLevelType;
    quiet?: boolean;
    verbose?: boolean;
    logFile?: string;
  } = {}) {
    this.consoleLogger = new ConsoleLogger({
      level: options.level,
      quiet: options.quiet,
      verbose: options.verbose,
    });

    if (options.logFile) {
      this.fileLogger = new FileLogger(options.logFile, options.level);
    }
  }

  error(message: string, ...args: any[]): void {
    this.consoleLogger.error(message, ...args);
    this.fileLogger?.error(message, ...args);
  }

  warn(message: string, ...args: any[]): void {
    this.consoleLogger.warn(message, ...args);
    this.fileLogger?.warn(message, ...args);
  }

  info(message: string, ...args: any[]): void {
    this.consoleLogger.info(message, ...args);
    this.fileLogger?.info(message, ...args);
  }

  debug(message: string, ...args: any[]): void {
    this.consoleLogger.debug(message, ...args);
    this.fileLogger?.debug(message, ...args);
  }

  success(message: string, ...args: any[]): void {
    (this.consoleLogger as any).success(message, ...args);
    this.fileLogger?.info(`SUCCESS: ${message}`, ...args);
  }

  progress(message: string, ...args: any[]): void {
    (this.consoleLogger as any).progress(message, ...args);
    this.fileLogger?.info(`PROGRESS: ${message}`, ...args);
  }

  config(message: string, ...args: any[]): void {
    (this.consoleLogger as any).config(message, ...args);
    this.fileLogger?.info(`CONFIG: ${message}`, ...args);
  }

  /**
   * Set verbose mode
   */
  setVerbose(verbose: boolean): void {
    this.consoleLogger.setVerbose(verbose);
  }

  /**
   * Set quiet mode
   */
  setQuiet(quiet: boolean): void {
    this.consoleLogger.setQuiet(quiet);
  }

  /**
   * Set log level
   */
  setLevel(level: LogLevelType): void {
    this.consoleLogger.setLevel(level);
  }

  /**
   * Get current log level
   */
  getLevel(): LogLevelType {
    return this.consoleLogger.getLevel();
  }
}

/**
 * Create a logger instance
 */
export function createLogger(options: {
  level?: LogLevelType;
  quiet?: boolean;
  verbose?: boolean;
  logFile?: string;
} = {}): ConsoleLogger | CombinedLogger {
  if (options.logFile) {
    return new CombinedLogger(options);
  }
  return new ConsoleLogger(options);
}

/**
 * Default logger instance
 */
export const logger = new CombinedLogger();

/**
 * Log formatting utilities
 */
export const format = {
  /**
   * Format file size in human readable format
   */
  fileSize(bytes: number): string {
    const units = ['B', 'KB', 'MB', 'GB'];
    let size = bytes;
    let unitIndex = 0;
    
    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }
    
    return `${size.toFixed(1)} ${units[unitIndex]}`;
  },

  /**
   * Format duration in human readable format
   */
  duration(ms: number): string {
    if (ms < 1000) {
      return `${ms}ms`;
    }
    
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    } else {
      return `${seconds}s`;
    }
  },

  /**
   * Format percentage
   */
  percentage(value: number, total: number): string {
    if (total === 0) return '0%';
    return `${Math.round((value / total) * 100)}%`;
  },

  /**
   * Format currency (USD)
   */
  currency(amount: number): string {
    return `$${amount.toFixed(4)}`;
  },

  /**
   * Format number with thousands separator
   */
  number(num: number): string {
    return num.toLocaleString();
  },
};

/**
 * Progress bar utility
 */
export class ProgressBar {
  private total: number;
  private current: number = 0;
  private width: number = 40;
  private logger: ConsoleLogger;

  constructor(total: number, logger?: ConsoleLogger) {
    this.total = total;
    this.logger = logger || new ConsoleLogger();
  }

  /**
   * Update progress
   */
  update(current: number, message?: string): void {
    this.current = current;
    const percentage = this.total > 0 ? current / this.total : 0;
    const filled = Math.round(this.width * percentage);
    const empty = this.width - filled;
    
    const bar = '█'.repeat(filled) + '░'.repeat(empty);
    const percent = Math.round(percentage * 100);
    
    const progressText = `[${bar}] ${percent}% (${current}/${this.total})`;
    const fullMessage = message ? `${progressText} ${message}` : progressText;
    
    // Clear line and write progress
    process.stdout.write('\r' + fullMessage);
    
    // Add newline if complete
    if (current >= this.total) {
      process.stdout.write('\n');
    }
  }

  /**
   * Complete the progress bar
   */
  complete(message?: string): void {
    this.update(this.total, message);
  }
}