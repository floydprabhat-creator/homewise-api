import type { Request, Response } from 'express';
import { SESSION_COOKIE } from '../../config/constants.js';
import { clearSessionCookie, setSessionCookie } from '../../lib/session-cookie.js';
import { getSession } from '../../utils/auth.js';
import * as authService from './auth.service.js';

export async function register(req: Request, res: Response) {
  const { session, tokenVersion } = await authService.register(req.body);
  setSessionCookie(res, session.user.id, tokenVersion);
  res.status(201).json(session);
}

export async function login(req: Request, res: Response) {
  const { session, tokenVersion } = await authService.login(req.body);
  setSessionCookie(res, session.user.id, tokenVersion);
  res.status(200).json(session);
}

export async function sendPasswordResetCode(req: Request, res: Response) {
  res.json(await authService.sendPasswordResetCode(req.body));
}

/** Issued after the change, so every older session is signed out and this one is fresh. */
export async function resetPassword(req: Request, res: Response) {
  const { session, tokenVersion } = await authService.resetPassword(req.body);
  setSessionCookie(res, session.user.id, tokenVersion);
  res.status(200).json(session);
}

export async function logout(req: Request, res: Response) {
  await authService.revokeSession(req.cookies?.[SESSION_COOKIE]);
  clearSessionCookie(res);
  res.status(204).end();
}

export async function me(req: Request, res: Response) {
  const session = await authService.getSessionContext(getSession(req).userId);
  res.status(200).json(session);
}
