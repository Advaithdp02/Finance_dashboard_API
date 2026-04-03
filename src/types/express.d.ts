import { Role, Status } from "@prisma/client";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: Role;
        status: Status;
      };
    }
  }
}

export {};  