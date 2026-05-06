import { Module } from "@nestjs/common";
import { InitController } from "./init.controller";
import { PrismaModule } from "src/core/database/prisma.module";

@Module({
  imports: [PrismaModule],
  controllers: [InitController],
})
export class InitModule {}
