import { Router } from 'express';
import { requireAuth } from '../../middleware/require-auth.js';
import { validate } from '../../middleware/validate.js';
import * as reportsController from './reports.controller.js';
import { spendingReportQuerySchema } from './reports.schemas.js';

export const reportsRouter = Router();

reportsRouter.use(requireAuth);
reportsRouter.get('/spending', validate({ query: spendingReportQuerySchema }), reportsController.spending);
