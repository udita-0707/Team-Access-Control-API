import type { Request, Response } from "express";
import * as authService from "./auth.service.js";
import type {
  LoginInput,
  LogoutInput,
  RefreshInput,
  SignupInput,
} from "./auth.dto.js";

export async function signup(req: Request, res: Response) {
  const result = await authService.signup(req.body as SignupInput);
  res.status(201).json(result);
}

export async function login(req: Request, res: Response) {
  const result = await authService.login(req.body as LoginInput);
  res.status(200).json(result);
}

export async function refresh(req: Request, res: Response) {
  const result = await authService.refresh(
    (req.body as RefreshInput).refreshToken
  );
  res.status(200).json(result);
}

export async function logout(req: Request, res: Response) {
  await authService.logout((req.body as LogoutInput).refreshToken);
  res.status(204).send();
}

export async function me(req: Request, res: Response) {
  const user = await authService.getMe(req.user!.userId);
  res.status(200).json({ user });
}
