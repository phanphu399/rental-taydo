import { Module } from '@nestjs/common';

import { AuditModule } from '../audit/audit.module.js';
import { MediaController } from './media.controller.js';
import { MediaRepository } from './media.repository.js';
import { MediaS3Service } from './media.s3.js';
import { MediaService } from './media.service.js';

@Module({
  imports: [AuditModule],
  controllers: [MediaController],
  providers: [MediaS3Service, MediaRepository, MediaService],
  exports: [MediaService, MediaS3Service, MediaRepository],
})
export class MediaModule {}
