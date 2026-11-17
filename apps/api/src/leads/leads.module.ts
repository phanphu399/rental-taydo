import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module.js';
import { ListingsModule } from '../listings/listings.module.js';
import { LeadsController } from './leads.controller.js';
import { LeadsRepository } from './leads.repository.js';
import { LeadsService } from './leads.service.js';
import { PublicLeadsController } from './public-leads.controller.js';

@Module({
  imports: [AuditModule, ListingsModule],
  controllers: [LeadsController, PublicLeadsController],
  providers: [LeadsRepository, LeadsService],
  exports: [LeadsService],
})
export class LeadsModule {}
