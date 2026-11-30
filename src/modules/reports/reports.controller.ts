import type { Request, Response } from 'express';
import { getAuth } from '../../utils/auth.js';
import * as reportsService from './reports.service.js';

export async function spending(req: Request, res: Response) {
  const { from, to } = res.locals.query;
  res.json(await reportsService.getSpendingReport(getAuth(req), from, to));
}
