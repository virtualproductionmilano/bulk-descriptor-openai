/**
 * Main entry point for the bulk image descriptor tool
 */

import { main } from './cli';

// Export main CLI function
export { main };

// Export all types and classes for programmatic use
export * from './types';
export { ConfigManager } from './config';
export { OpenAIService } from './services/openai';
export { ImageProcessor } from './services/imageProcessor';
export { BatchProcessor } from './services/batchProcessor';
export { logger, createLogger } from './utils/logger';
export { utils } from './utils/helpers';
export { CLIApp } from './cli';

// Run CLI if this file is executed directly
if (require.main === module) {
  main().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}