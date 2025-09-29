/**
 * Image processing service for scanning and validating image files
 */

import * as fs from 'fs-extra';
import * as path from 'path';
import sharp from 'sharp';
import { AppConfig, ImageFile, FileSystemError } from '../types';
import { logger } from '../utils/logger';

/**
 * Image processing service
 */
export class ImageProcessor {
  private config: AppConfig;

  constructor(config: AppConfig) {
    this.config = config;
  }

  /**
   * Scan directory for image files
   */
  async scanImages(): Promise<ImageFile[]> {
    const inputDir = path.resolve(this.config.images.inputDir);
    logger.debug(`Starting image scan in directory: ${inputDir}`);
    
    try {
      // Ensure directory exists
      logger.debug(`Checking if input directory exists: ${inputDir}`);
      if (!await fs.pathExists(inputDir)) {
        logger.error(`Input directory does not exist: ${inputDir}`);
        throw new FileSystemError(`Input directory does not exist: ${inputDir}`, inputDir);
      }
      logger.debug(`Input directory exists and is accessible`);

      // Read directory contents
      logger.debug(`Reading directory contents...`);
      const files = await fs.readdir(inputDir);
      logger.debug(`Found ${files.length} files/directories in input directory`);
      const imageFiles: ImageFile[] = [];

      for (const file of files) {
        const filePath = path.join(inputDir, file);
        logger.debug(`Processing file: ${file}`);
        
        try {
          const stats = await fs.stat(filePath);
          logger.debug(`File stats - Size: ${stats.size} bytes, IsDirectory: ${stats.isDirectory()}`);

          // Skip directories
          if (stats.isDirectory()) {
            logger.debug(`Skipping directory: ${file}`);
            continue;
          }

          // Check if it's a supported image format
          const extension = path.extname(file).toLowerCase();
          logger.debug(`File extension: ${extension}`);
          if (!this.config.images.supportedFormats.includes(extension)) {
            logger.debug(`Skipping unsupported format: ${file} (${extension})`);
            continue;
          }
          logger.debug(`File has supported format: ${extension}`);

          // Create ImageFile object
          const imageFile = await this.createImageFile(filePath, stats);
          imageFiles.push(imageFile);
          logger.debug(`Added image file: ${imageFile.name} (${imageFile.size} bytes)`);
        } catch (error) {
          logger.error(`Error processing file ${file}: ${error instanceof Error ? error.message : String(error)}`);
          if (error instanceof Error && error.stack) {
            logger.debug(`Stack trace: ${error.stack}`);
          }
        }
      }

      const sortedImages = imageFiles.sort((a, b) => a.name.localeCompare(b.name));
      logger.info(`Image scan completed. Found ${sortedImages.length} valid image files`);
      logger.debug(`Supported formats: ${this.config.images.supportedFormats.join(', ')}`);
      return sortedImages;
    } catch (error) {
      if (error instanceof FileSystemError) {
        logger.error(`FileSystemError during image scan: ${error.message}`);
        throw error;
      }
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error(`Failed to scan images: ${errorMessage}`);
      if (error instanceof Error && error.stack) {
        logger.debug(`Stack trace: ${error.stack}`);
      }
      throw new FileSystemError(`Failed to scan images: ${errorMessage}`, inputDir);
    }
  }

  /**
   * Create ImageFile object from file path
   */
  private async createImageFile(filePath: string, stats: fs.Stats): Promise<ImageFile> {
    logger.debug(`Creating ImageFile object for: ${filePath}`);
    const parsedPath = path.parse(filePath);
    const descriptionPath = path.join(parsedPath.dir, `${parsedPath.name}.txt`);
    
    logger.debug(`Description path: ${descriptionPath}`);
    const hasDescription = await fs.pathExists(descriptionPath);
    logger.debug(`Has existing description: ${hasDescription}`);
    
    const imageFile = {
      path: filePath,
      name: parsedPath.name,
      extension: parsedPath.ext,
      size: stats.size,
      hasDescription,
      descriptionPath,
    };
    
    logger.debug(`Created ImageFile: ${JSON.stringify(imageFile, null, 2)}`);
    return imageFile;
  }

  /**
   * Validate image file
   */
  async validateImage(imageFile: ImageFile): Promise<boolean> {
    logger.debug(`Starting validation for image: ${imageFile.name}`);
    logger.debug(`Image path: ${imageFile.path}`);
    logger.debug(`Image size: ${imageFile.size} bytes (${(imageFile.size / (1024 * 1024)).toFixed(2)}MB)`);
    
    try {
      // Check file exists
      logger.debug(`Checking if file exists: ${imageFile.path}`);
      if (!await fs.pathExists(imageFile.path)) {
        logger.error(`Image file does not exist: ${imageFile.path}`);
        throw new FileSystemError(`Image file does not exist: ${imageFile.path}`, imageFile.path);
      }
      logger.debug(`File exists and is accessible`);

      // Check file size
      const sizeMB = imageFile.size / (1024 * 1024);
      logger.debug(`File size: ${sizeMB.toFixed(2)}MB (max allowed: ${this.config.images.maxSizeMB}MB)`);
      if (sizeMB > this.config.images.maxSizeMB) {
        logger.error(`Image file too large: ${sizeMB.toFixed(2)}MB (max: ${this.config.images.maxSizeMB}MB)`);
        throw new Error(`Image file too large: ${sizeMB.toFixed(2)}MB (max: ${this.config.images.maxSizeMB}MB)`);
      }
      logger.debug(`File size is within limits`);

      // Validate image format using Sharp
      logger.debug(`Validating image format using Sharp...`);
      const metadata = await sharp(imageFile.path).metadata();
      logger.debug(`Sharp metadata: ${JSON.stringify({
        format: metadata.format,
        width: metadata.width,
        height: metadata.height,
        channels: metadata.channels,
        density: metadata.density
      }, null, 2)}`);
      
      logger.debug(`Image validation successful for: ${imageFile.name}`);
      return true;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error(`Image validation failed for ${imageFile.name}: ${errorMessage}`);
      if (error instanceof Error && error.stack) {
        logger.debug(`Validation error stack trace: ${error.stack}`);
      }
      throw new Error(`Image validation failed: ${errorMessage}`);
    }
  }

  /**
   * Get image metadata
   */
  async getImageMetadata(imageFile: ImageFile): Promise<sharp.Metadata> {
    logger.debug(`Getting metadata for image: ${imageFile.name}`);
    try {
      const metadata = await sharp(imageFile.path).metadata();
      logger.debug(`Retrieved metadata for ${imageFile.name}: ${JSON.stringify({
        format: metadata.format,
        width: metadata.width,
        height: metadata.height,
        channels: metadata.channels,
        space: metadata.space,
        density: metadata.density
      }, null, 2)}`);
      return metadata;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error(`Failed to get image metadata for ${imageFile.name}: ${errorMessage}`);
      if (error instanceof Error && error.stack) {
        logger.debug(`Metadata error stack trace: ${error.stack}`);
      }
      throw new Error(`Failed to get image metadata: ${errorMessage}`);
    }
  }

  /**
   * Filter images based on processing options
   */
  filterImages(images: ImageFile[], options: {
    skipExisting?: boolean;
    includePattern?: string;
    excludePattern?: string;
  } = {}): ImageFile[] {
    let filtered = [...images];

    // Skip images that already have descriptions
    if (options.skipExisting && !this.config.output.overwriteExisting) {
      filtered = filtered.filter(img => !img.hasDescription);
    }

    // Include pattern filter
    if (options.includePattern) {
      const regex = new RegExp(options.includePattern, 'i');
      filtered = filtered.filter(img => regex.test(img.name));
    }

    // Exclude pattern filter
    if (options.excludePattern) {
      const regex = new RegExp(options.excludePattern, 'i');
      filtered = filtered.filter(img => !regex.test(img.name));
    }

    return filtered;
  }

  /**
   * Write description to file
   */
  async writeDescription(imageFile: ImageFile, description: string): Promise<void> {
    logger.debug(`Writing description for image: ${imageFile.name}`);
    logger.debug(`Description path: ${imageFile.descriptionPath}`);
    logger.debug(`Description length: ${description.length} characters`);
    logger.debug(`Overwrite existing: ${this.config.output.overwriteExisting}`);
    logger.debug(`Include metadata: ${this.config.output.includeMetadata}`);
    
    try {
      // Check if file already exists and overwrite is disabled
      if (imageFile.hasDescription && !this.config.output.overwriteExisting) {
        logger.error(`Description file already exists and overwrite is disabled: ${imageFile.descriptionPath}`);
        throw new Error(`Description file already exists and overwrite is disabled: ${imageFile.descriptionPath}`);
      }

      // Ensure directory exists
      const outputDir = path.dirname(imageFile.descriptionPath);
      logger.debug(`Ensuring output directory exists: ${outputDir}`);
      await fs.ensureDir(outputDir);
      logger.debug(`Output directory is ready`);

      // Format description
      let formattedDescription = description.trim();
      logger.debug(`Trimmed description length: ${formattedDescription.length} characters`);
      
      // Add metadata if enabled
      if (this.config.output.includeMetadata) {
        logger.debug(`Adding metadata to description...`);
        const metadata = await this.getImageMetadata(imageFile);
        const metadataText = this.formatMetadata(imageFile, metadata);
        formattedDescription += `\n\n${metadataText}`;
        logger.debug(`Final description length with metadata: ${formattedDescription.length} characters`);
      }

      // Write to file
      logger.debug(`Writing description to file: ${imageFile.descriptionPath}`);
      await fs.writeFile(imageFile.descriptionPath, formattedDescription, 'utf-8');
      logger.debug(`Successfully wrote description for: ${imageFile.name}`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error(`Failed to write description for ${imageFile.name}: ${errorMessage}`);
      if (error instanceof Error && error.stack) {
        logger.debug(`Write error stack trace: ${error.stack}`);
      }
      throw new FileSystemError(
        `Failed to write description: ${errorMessage}`,
        imageFile.descriptionPath
      );
    }
  }

  /**
   * Format metadata for inclusion in description
   */
  private formatMetadata(imageFile: ImageFile, metadata: sharp.Metadata): string {
    const lines = [
      '--- Image Metadata ---',
      `File: ${path.basename(imageFile.path)}`,
      `Size: ${metadata.width}x${metadata.height}`,
      `Format: ${metadata.format}`,
      `File Size: ${(imageFile.size / 1024).toFixed(1)} KB`,
    ];

    if (metadata.density) {
      lines.push(`Density: ${metadata.density} DPI`);
    }

    if (metadata.hasAlpha) {
      lines.push('Has Alpha Channel: Yes');
    }

    return lines.join('\n');
  }

  /**
   * Read existing description
   */
  async readDescription(imageFile: ImageFile): Promise<string | null> {
    try {
      if (!imageFile.hasDescription) {
        return null;
      }
      return await fs.readFile(imageFile.descriptionPath, 'utf-8');
    } catch (error) {
      return null;
    }
  }

  /**
   * Get processing statistics
   */
  getProcessingStats(images: ImageFile[]): {
    total: number;
    withDescriptions: number;
    withoutDescriptions: number;
    totalSize: number;
    averageSize: number;
  } {
    const total = images.length;
    const withDescriptions = images.filter(img => img.hasDescription).length;
    const withoutDescriptions = total - withDescriptions;
    const totalSize = images.reduce((sum, img) => sum + img.size, 0);
    const averageSize = total > 0 ? totalSize / total : 0;

    return {
      total,
      withDescriptions,
      withoutDescriptions,
      totalSize,
      averageSize,
    };
  }

  /**
   * Create images directory if it doesn't exist
   */
  async ensureImagesDirectory(): Promise<void> {
    const inputDir = path.resolve(this.config.images.inputDir);
    await fs.ensureDir(inputDir);
  }

  /**
   * Validate all images in batch
   */
  async validateAllImages(images: ImageFile[]): Promise<{
    valid: ImageFile[];
    invalid: Array<{ image: ImageFile; error: string }>;
  }> {
    const valid: ImageFile[] = [];
    const invalid: Array<{ image: ImageFile; error: string }> = [];

    for (const image of images) {
      try {
        await this.validateImage(image);
        valid.push(image);
      } catch (error) {
        invalid.push({ image, error: error instanceof Error ? error.message : String(error) });
      }
    }

    return { valid, invalid };
  }

  /**
   * Get supported image formats
   */
  getSupportedFormats(): string[] {
    return [...this.config.images.supportedFormats];
  }

  /**
   * Check if file is a supported image format
   */
  isSupportedFormat(filePath: string): boolean {
    const extension = path.extname(filePath).toLowerCase();
    return this.config.images.supportedFormats.includes(extension);
  }

  /**
   * Get images that already have existing descriptions
   */
  getExistingDescriptions(images: ImageFile[]): ImageFile[] {
    return images.filter(img => img.hasDescription);
  }
}