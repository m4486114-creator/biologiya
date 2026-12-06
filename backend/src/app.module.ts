import path from 'node:path';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ServeStaticModule } from '@nestjs/serve-static';
import { AnatomyModule } from './anatomy/anatomy.module.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      useFactory: () => ({
        uri: process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/anatomy_lab',
      }),
    }),
    ServeStaticModule.forRoot({
      rootPath: path.resolve(process.cwd(), '..', 'assets'),
      serveRoot: '/assets',
      serveStaticOptions: {
        index: false,
        setHeaders: (res) => {
          res.setHeader('Access-Control-Allow-Origin', '*');
          res.setHeader('Cache-Control', 'public, max-age=3600');
        },
      },
    }),
    AnatomyModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
