import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module.js';
import { DatabaseModule } from '../common/database.module.js';
import { PropertiesModule } from '../properties/properties.module.js';
import { ListingsController } from './listings.controller.js';
import { ListingsRepository } from './listings.repository.js';
import { ListingsService } from './listings.service.js';
import { ListingsTtlService } from './listings-ttl.service.js';
import { PublicListingsController } from './public-listings.controller.js';

@Module({
  imports: [DatabaseModule, AuditModule, PropertiesModule],
  controllers: [ListingsController, PublicListingsController],
  providers: [ListingsRepository, ListingsService, ListingsTtlService],
  exports: [ListingsService, ListingsRepository, ListingsTtlService],
})
export class ListingsModule {}
