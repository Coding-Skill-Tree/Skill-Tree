import { Router } from 'express';
import { pool } from '../db/pool.js';
import { sendSuccess } from '../lib/api-response.js';
import { HttpError, validationError } from '../lib/http-error.js';
import { requireMember } from '../middleware/require-member.js';
import {
  clearMemberNotifications,
  listMemberNotifications,
  markNotificationRead,
} from '../services/notification-service.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const notificationsRouter = Router();

notificationsRouter.get('/notifications', requireMember, async (request, response, next) => {
  try {
    const data = await listMemberNotifications(pool, request.member.id);
    return sendSuccess(response, data);
  } catch (error) {
    return next(error);
  }
});

notificationsRouter.patch('/notifications/:notificationId/read', requireMember, async (request, response, next) => {
  try {
    const { notificationId } = request.params;
    if (!UUID_PATTERN.test(notificationId)) {
      throw validationError({ notificationId: 'notificationId 格式不正確' });
    }

    const data = await markNotificationRead(pool, { userId: request.member.id, notificationId });
    if (!data) throw new HttpError(404, 'NOTIFICATION_NOT_FOUND', '找不到此通知');
    return sendSuccess(response, data);
  } catch (error) {
    return next(error);
  }
});

notificationsRouter.delete('/notifications', requireMember, async (request, response, next) => {
  try {
    const data = await clearMemberNotifications(pool, request.member.id);
    return sendSuccess(response, data);
  } catch (error) {
    return next(error);
  }
});
