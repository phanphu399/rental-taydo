import { Module } from '@nestjs/common';

import { AuditModule } from '../audit/audit.module.js';

import {
  AdminLandmarksController,
  PublicLandmarksController,
  PublicLocationsController,
} from './geo.controller.js';
import { GeoRepository } from './geo.repository.js';
import { GeoService } from './geo.service.js';

@Module({
  imports: [AuditModule],
  controllers: [PublicLocationsController, PublicLandmarksController, AdminLandmarksController],
  providers: [GeoRepository, GeoService],
  exports: [GeoService],
})
export class GeoModule {}
