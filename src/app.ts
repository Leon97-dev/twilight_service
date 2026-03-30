import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import path from 'path';
import { corsOptions } from './config/cors.js';
import { env } from './config/env.js';
import { requestIdMiddleware } from './middleware/requestId.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import healthRouter from './shared/health/health.route.js';
import uploadRouter from './shared/upload/upload.route.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { userRouter } from './modules/user/user.routes.js';
import { novelRouter } from './modules/novel/novel.routes.js';
import { chapterRouter } from './modules/chapter/chapter.routes.js';
import { commentRouter } from './modules/comment/comment.routes.js';
import { likeRouter } from './modules/like/like.routes.js';
import { paymentRouter } from './modules/payment/payment.routes.js';
import { notificationRouter } from './modules/notification/notification.routes.js';

export const app = express();

app.use(requestIdMiddleware);
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(corsOptions);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(
  '/uploads',
  express.static(path.resolve(process.cwd(), env.fileUploadPath))
);

app.use('/api/health', healthRouter);
app.use('/api/uploads', uploadRouter);
app.use('/api/auth', authRouter);
app.use('/api/users', userRouter);
app.use('/api', novelRouter);
app.use('/api', chapterRouter);
app.use('/api', commentRouter);
app.use('/api', likeRouter);
app.use('/api', paymentRouter);
app.use('/api', notificationRouter);

app.use(notFoundHandler);
app.use(errorHandler);
