import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { readFile, writeFile } from 'node:fs/promises';
import { hashPassword } from '../auth.mjs';
import { Writable } from 'node:stream';
let muted = false;
const output = new Writable({ write(chunk, encoding, callback) { if (!muted) stdout.write(chunk, encoding); callback(); } });
const rl = createInterface({ input: stdin, output, terminal: Boolean(stdin.isTTY && stdout.isTTY) });
try {
  const username = (await rl.question('Username: ')).trim();
  if (!stdin.isTTY) throw new Error('Use an interactive terminal for password setup');
  stdout.write('Password (minimum 12 characters; hidden): ');
  muted = true;
  const password = await rl.question('');
  muted = false; stdout.write('\n');
  if (!/^[\w.@-]{3,64}$/.test(username) || password.length < 12 || password.length > 256) throw new Error('Invalid username or password length');
  let env = ''; try { env = await readFile('.env', 'utf8'); } catch (e) { if(e.code !== 'ENOENT') throw e; }
  env = env.split(/\r?\n/).filter(line => !/^AUTH_(USERNAME|PASSWORD_HASH)=/.test(line)).join('\n').trim();
  await writeFile('.env', `${env}\nAUTH_USERNAME=${username}\nAUTH_PASSWORD_HASH=${hashPassword(password)}\n`, { mode: 0o600 });
  console.log('Credentials saved as a salted password hash in .env. Restart PULSE.');
} finally { muted = false; rl.close(); }
