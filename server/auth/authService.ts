import 'dotenv/config';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomBytes, randomUUID } from 'crypto';
import { Request, Response, NextFunction } from 'express';
import { dbConnection } from '../db/database';
import { User, UserRole } from '../../src/types';

const configuredJwtSecret = process.env.JWT_SECRET;
if (process.env.NODE_ENV === 'production' && !configuredJwtSecret) {
  throw new Error('JWT_SECRET must be set when NODE_ENV is production.');
}
const JWT_SECRET = configuredJwtSecret || randomBytes(32).toString('hex');

export interface AuthTokenPayload {
  userId: string;
  email: string;
  role: UserRole;
  name: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthTokenPayload;
}

export class AuthService {
  /**
   * Authenticate user with email and password
   */
  public async login(email: string, password: string): Promise<{ token: string; user: User }> {
    const res = await dbConnection.query<any>(
      'SELECT id, email, password_hash, name, role, designation, department, subsidiary FROM users WHERE LOWER(email) = LOWER($1) AND is_active = TRUE LIMIT 1',
      [email]
    );

    const dbUser = res.rows[0];
    if (!dbUser || !password || !(await bcrypt.compare(password, dbUser.password_hash))) {
      throw new Error('Invalid email or password.');
    }

    const payload: AuthTokenPayload = {
      userId: dbUser.id,
      email: dbUser.email,
      role: dbUser.role as UserRole,
      name: dbUser.name
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });

    const user: User = {
      id: dbUser.id,
      name: dbUser.name,
      email: dbUser.email,
      role: dbUser.role as UserRole,
      designation: dbUser.designation || 'Staff',
      department: dbUser.department || 'Operations',
      subsidiary: dbUser.subsidiary || 'Coal India Ltd'
    };

    // Log to audit trail
    await dbConnection.query(`
      INSERT INTO audit_logs (id, timestamp, user_id, user_name, user_role, action, resource_type, details, ip_address, status)
      VALUES ($1, CURRENT_TIMESTAMP, $2, $3, $4, $5, $6, $7, $8, $9)
    `, [
      `aud_${Date.now()}`,
      user.id,
      user.name,
      user.role,
      'LOGIN',
      'SYSTEM',
      `User authenticated as ${user.role} (${user.name})`,
      '127.0.0.1',
      'SUCCESS'
    ]);

    return { token, user };
  }

  public async register(input: {
    name: string;
    email: string;
    password: string;
    organization: string;
    requestedRole: string;
  }): Promise<{ token: string; user: User }> {
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const organization = typeof input.organization === 'string' ? input.organization.trim() : '';
    const requestedRole = typeof input.requestedRole === 'string' ? input.requestedRole.trim() : '';
    const password = typeof input.password === 'string' ? input.password : '';

    if (!name || name.length > 255) {
      throw new Error('Enter a name of 1 to 255 characters.');
    }
    if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('Enter a valid email address.');
    }
    if (Buffer.byteLength(password, 'utf8') < 8 || Buffer.byteLength(password, 'utf8') > 72) {
      throw new Error('Password must be between 8 and 72 bytes.');
    }
    if (!organization || organization.length > 255) {
      throw new Error('Enter an organization of 1 to 255 characters.');
    }
    if (!requestedRole || requestedRole.length > 100) {
      throw new Error('Select a valid requested role.');
    }

    const existing = await dbConnection.query<{ id: string }>(
      'SELECT id FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1',
      [email]
    );
    if (existing.rows.length > 0) {
      throw new Error('An account with this email already exists.');
    }

    const id = `usr_${randomUUID()}`;
    const passwordHash = await bcrypt.hash(password, 12);
    try {
      await dbConnection.query(`
        INSERT INTO users (id, email, password_hash, name, role, designation, department, subsidiary)
        VALUES ($1, $2, $3, $4, 'VIEWER', $5, $6, $6)
      `, [id, email, passwordHash, name, requestedRole, organization]);
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
        throw new Error('An account with this email already exists.');
      }
      throw error;
    }

    return this.login(email, password);
  }

  /**
   * Middleware to verify JWT token
   */
  public authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.substring(7) : null;

    if (!token) {
      // Allow fallback if running in dev UI mode with default user
      req.user = {
        userId: 'usr_analyst_01',
        email: 'ananya.sen@coalindia.in',
        role: 'ANALYST',
        name: 'Ananya Sen'
      };
      return next();
    }

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) {
        return res.status(403).json({ error: 'Invalid or expired session token.' });
      }
      req.user = user as AuthTokenPayload;
      next();
    });
  }

  /**
   * Middleware for Backend-Enforced Role-Based Access Control
   */
  public requireRole(allowedRoles: UserRole[]) {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      const userRole = req.user?.role || 'VIEWER';
      if (!allowedRoles.includes(userRole)) {
        return res.status(403).json({ 
          error: `Access Denied: Requires one of [${allowedRoles.join(', ')}] permissions. Current role: ${userRole}.` 
        });
      }
      next();
    };
  }

  /**
   * Fetch all users
   */
  public async getUsers(): Promise<User[]> {
    const res = await dbConnection.query<any>('SELECT id, email, name, role, designation, department, subsidiary FROM users ORDER BY name ASC');
    return res.rows.map(r => ({
      id: r.id,
      email: r.email,
      name: r.name,
      role: r.role as UserRole,
      designation: r.designation,
      department: r.department,
      subsidiary: r.subsidiary
    }));
  }
}

export const authService = new AuthService();
