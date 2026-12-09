import { scryptSync, randomBytes, timingSafeEqual } from 'node:crypto';
const sessions = new Map();
const attempts = new Map();
export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
}
export function verifyPassword(password, hash) {
  try {
    const [salt, encoded] = hash.split(':');
    const expected = Buffer.from(encoded, 'hex');
    const actual = scryptSync(password, salt, 64);
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch { return false; }
}
export function authenticate(req) {
  const token = req.headers.cookie?.match(/(?:^|;\s*)pulse_session=([a-f0-9]{64})(?:;|$)/)?.[1];
  const session = sessions.get(token);
  if (!session || session.expires < Date.now()) { sessions.delete(token); return null; }
  return { ...session, token };
}
export function login(req, username, password) {
  const ip = req.socket.remoteAddress;
  const now = Date.now();
  for (const [key, record] of attempts) if (now - record.start > 900000) attempts.delete(key);
  for (const [key, record] of sessions) if (record.expires < now) sessions.delete(key);
  const record = attempts.get(ip) || { start: now, count: 0 };
  if (record.count >= 10) return { limited: true };
  record.count++; attempts.set(ip, record);
  const valid = verifyPassword(password, process.env.AUTH_PASSWORD_HASH || '');
  if (!valid || username !== process.env.AUTH_USERNAME) return null;
  attempts.delete(ip);
  if (sessions.size >= 1000) sessions.delete(sessions.keys().next().value);
  const token = randomBytes(32).toString('hex');
  const csrf = randomBytes(24).toString('hex');
  sessions.set(token, { username, csrf, expires: now + 12 * 3600000 });
  return { token, csrf, username };
}
export function logout(token) { sessions.delete(token); }
export const cookie = (token, clear = false) => `pulse_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${clear ? 0 : 43200}${process.env.COOKIE_SECURE === 'true' ? '; Secure' : ''}`;
