import { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { DecodedIdToken } from 'firebase-admin/auth';
import { db } from '../db/index.ts';
import { users, roles } from '../db/schema.ts';
import { eq } from 'drizzle-orm';

export interface AuthRequest extends Request {
  user?: DecodedIdToken & {
    dbId: number;
    dbRole: string;
    dbName: string;
  };
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing authorization header.' });
  }

  const token = authHeader.split('Bearer ')[1];
  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    
    // Fetch or create user in PostgreSQL
    let dbUser = await db.select()
      .from(users)
      .where(eq(users.uid, decodedToken.uid))
      .limit(1)
      .then(r => r[0]);

    if (!dbUser) {
      // Find count of users to make the first user Admin (roleId 2)
      const allUsers = await db.select({ id: users.id }).from(users).limit(1);
      const isFirst = allUsers.length === 0;
      const roleId = isFirst ? 2 : 4; // 2: Admin, 4: SalesRep

      const inserted = await db.insert(users)
        .values({
          uid: decodedToken.uid,
          email: decodedToken.email || '',
          name: decodedToken.name || (decodedToken.email ? decodedToken.email.split('@')[0] : 'User'),
          roleId: roleId,
        })
        .returning()
        .then(r => r[0]);
      
      dbUser = inserted;
    }

    // Resolve Role Name
    let dbRole = 'SalesRep';
    if (dbUser.roleId) {
      const r = await db.select({ name: roles.name })
        .from(roles)
        .where(eq(roles.id, dbUser.roleId))
        .limit(1)
        .then(result => result[0]);
      if (r) {
        dbRole = r.name;
      }
    }

    req.user = {
      ...decodedToken,
      dbId: dbUser.id,
      dbRole: dbRole,
      dbName: dbUser.name || 'User',
    };

    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token or database sync:', error);
    return res.status(401).json({ error: 'Unauthorized: Invalid or expired token.' });
  }
};

// Protect routes by specific roles (e.g. checkRole(['Admin', 'Manager']))
export const checkRole = (allowedRoles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required.' });
    }

    if (!allowedRoles.includes(req.user.dbRole)) {
      return res.status(403).json({
        error: `Forbidden: Resource restricted. Required roles: [${allowedRoles.join(', ')}]. Your role: ${req.user.dbRole}`,
      });
    }

    next();
  };
};
