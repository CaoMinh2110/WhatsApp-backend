import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { initializeApp, cert, getApps, App } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';
import * as fs from 'fs';
import * as path from 'path';
import { DeviceTokensService } from '../device-tokens/device-tokens.service';

@Injectable()
export class NotificationsService implements OnModuleInit {
  private readonly logger = new Logger(NotificationsService.name);
  private firebaseApp: App | null = null;

  constructor(
    private readonly configService: ConfigService,
    private readonly deviceTokensService: DeviceTokensService,
  ) {}

  onModuleInit() {
    // tránh khởi tạo lại khi hot-reload (watch mode)
    const existingApps = getApps();
    if (existingApps.length > 0) {
      this.firebaseApp = existingApps[0];
      return;
    }

    const serviceAccountPath = this.configService.get<string>(
      'FIREBASE_SERVICE_ACCOUNT_PATH',
    );

    if (!serviceAccountPath) {
      this.logger.warn(
        'FIREBASE_SERVICE_ACCOUNT_PATH chưa cấu hình trong .env - push notification sẽ không hoạt động',
      );
      return;
    }

    try {
      const fullPath = path.resolve(process.cwd(), serviceAccountPath);
      const serviceAccount = JSON.parse(fs.readFileSync(fullPath, 'utf8'));

      this.firebaseApp = initializeApp({
        credential: cert(serviceAccount),
      });

      this.logger.log('Firebase Admin SDK đã khởi tạo thành công');
    } catch (error) {
      this.logger.error('Không đọc được file service account Firebase', error);
    }
  }

  async sendToTokens(
    tokens: string[],
    title: string,
    body: string,
    data?: Record<string, string>,
  ): Promise<void> {
    if (!this.firebaseApp || tokens.length === 0) return;

    try {
      const response = await getMessaging(
        this.firebaseApp,
      ).sendEachForMulticast({
        tokens,
        notification: { title, body },
        data,
        android: { priority: 'high' },
      });

      this.logger.log(
        `Push FCM: ${response.successCount}/${tokens.length} thành công`,
      );

      // Token hết hạn / app đã gỡ -> tự xoá khỏi DB để lần sau khỏi gửi lại
      response.responses.forEach((res, idx) => {
        if (!res.success) {
          const errorCode = res.error?.code;
          this.logger.warn(`Token lỗi [${errorCode}] tại index ${idx}`);

          if (
            errorCode === 'messaging/registration-token-not-registered' ||
            errorCode === 'messaging/invalid-registration-token'
          ) {
            this.deviceTokensService.remove(tokens[idx]).catch(() => null);
          }
        }
      });
    } catch (error) {
      this.logger.error('Lỗi gửi FCM push', error);
    }
  }
}
