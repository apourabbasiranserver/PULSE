import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, verifyPassword, login } from './auth.mjs';
import { validateInventory } from './storage.mjs';
test('password hashes are salted and reject incorrect credentials',()=>{
  const hash=hashPassword('a-long-test-password');
  assert.notEqual(hash,hashPassword('a-long-test-password'));
  assert.equal(verifyPassword('a-long-test-password',hash),true);
  assert.equal(verifyPassword('wrong',hash),false);
  assert.equal(verifyPassword('wrong','broken'),false);
});
test('inventory validates duplicates, data types and strips extra fields',()=>{
  const item={hostname:'server-01',provider:'Hetzner'};
  assert.throws(()=>validateInventory([item,item]));
  assert.throws(()=>validateInventory([{...item,services:[]} ]));
  assert.throws(()=>validateInventory([{...item,provider:'invalid'}]));
  assert.throws(()=>validateInventory([{...item,hostname:''}]));
  assert.equal(validateInventory([{...item,password:'do not store'}])[0].password,undefined);
});
test('login attempts are throttled per remote address',()=>{
  const req={socket:{remoteAddress:'test-rate-limit'}};
  for(let i=0;i<10;i++)assert.equal(login(req,'invalid','invalid'),null);
  assert.equal(login(req,'invalid','invalid').limited,true);
});
