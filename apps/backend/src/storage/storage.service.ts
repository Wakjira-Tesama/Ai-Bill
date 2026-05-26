import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
import { Readable } from 'stream';

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private configured = false;

  constructor(private config: ConfigService) {
    const cloudName = config.get('CLOUDINARY_CLOUD_NAME');
    if (cloudName) {
      cloudinary.config({
        cloud_name: cloudName,
        api_key: config.get('CLOUDINARY_API_KEY'),
        api_secret: config.get('CLOUDINARY_API_SECRET'),
      });
      this.configured = true;
    }
  }

  async uploadBuffer(
    buffer: Buffer,
    folder: string,
    filename: string,
    mimeType: string,
  ): Promise<string> {
    if (!this.configured) {
      const localPath = `uploads/${folder}/${filename}`;
      this.logger.warn(`Cloudinary not configured, using mock URL: ${localPath}`);
      return `https://storage.example.com/${localPath}`;
    }

    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: `telebirr-bills/${folder}`,
          resource_type: 'auto',
          public_id: filename.replace(/\.[^.]+$/, ''),
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result!.secure_url);
        },
      );
      Readable.from(buffer).pipe(uploadStream);
    });
  }
}
