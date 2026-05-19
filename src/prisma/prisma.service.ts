import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  constructor() {
    super(); // مهم جدًا: بدون أي options نهائيًا
  }

  async onModuleInit() {
    await this.$connect();
  }
}