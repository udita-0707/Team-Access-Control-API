import "express";

declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        email: string;
      };
      membership?: {
        userId: string;
        orgId: string;
        roleId: string;
        roleName: string;
      };
    }
  }
}

export {};
