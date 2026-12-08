// End-to-end API tests. Needs a running MongoDB.
// Run: npm test   (uses TEST_MONGO_URI or mongodb://127.0.0.1:27017/rural-skill-test, which it wipes)
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret';
process.env.AUTH_RATE_LIMIT = '1000';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const app = require('../server');

const MONGO = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/rural-skill-test';
let server;
let base;

const api = async (method, path, { token, body } = {}) => {
  const res = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json() };
};

const future = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
const signup = (name, role, extra = {}) =>
  api('POST', '/api/auth/register', {
    body: { name, email: `${name}@t.com`, password: 'secret1', role, location: 'Patna', ...extra },
  });

const ctx = {};

before(async () => {
  await mongoose.connect(MONGO);
  await mongoose.connection.db.dropDatabase();
  await mongoose.model('Registration').syncIndexes();
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server.close();
  await mongoose.connection.db.dropDatabase();
  await mongoose.disconnect();
});

test('auth: register, validation, login, me', async () => {
  const bad = await signup('x', 'participant', { password: '1' });
  assert.equal(bad.status, 400);

  const org = await signup('org', 'organizer');
  const org2 = await signup('org2', 'organizer');
  const p1 = await signup('p1', 'participant', { phone: '9876543210' });
  const p2 = await signup('p2', 'participant');
  const p3 = await signup('p3', 'participant');
  for (const r of [org, org2, p1, p2, p3]) assert.equal(r.status, 201, JSON.stringify(r.body));
  Object.assign(ctx, { org: org.body.token, org2: org2.body.token, p1: p1.body.token, p2: p2.body.token, p3: p3.body.token });

  const dup = await signup('p1', 'participant');
  assert.equal(dup.status, 400);

  const login = await api('POST', '/api/auth/login', { body: { email: 'P1@t.com', password: 'secret1' } });
  assert.equal(login.status, 200);
  const wrong = await api('POST', '/api/auth/login', { body: { email: 'p1@t.com', password: 'nope' } });
  assert.equal(wrong.status, 401);

  const me = await api('GET', '/api/auth/me', { token: ctx.p1 });
  assert.equal(me.body.user.phone, '9876543210');
});

test('workshops: create validation + role check', async () => {
  const past = await api('POST', '/api/workshops', { token: ctx.org, body: { title: 'A', skillType: 'farming', location: 'Gaya', date: '2020-01-01' } });
  assert.equal(past.status, 400);
  const badSkill = await api('POST', '/api/workshops', { token: ctx.org, body: { title: 'A', skillType: 'cooking', location: 'Gaya', date: future(3) } });
  assert.equal(badSkill.status, 400);
  const asParticipant = await api('POST', '/api/workshops', { token: ctx.p1, body: { title: 'A', skillType: 'farming', location: 'Gaya', date: future(3) } });
  assert.equal(asParticipant.status, 403);

  const ok = await api('POST', '/api/workshops', {
    token: ctx.org,
    body: { title: 'Kheti (test)', skillType: 'farming', location: 'Gaya', date: future(3), maxParticipants: 2, organizer: 'hacker' },
  });
  assert.equal(ok.status, 201, JSON.stringify(ok.body));
  ctx.w = ok.body.data._id;
});

test('search: special chars do not crash, filters work', async () => {
  const weird = await api('GET', '/api/workshops?search=' + encodeURIComponent('[(abc'));
  assert.equal(weird.status, 200);
  assert.equal(weird.body.count, 0);
  const paren = await api('GET', '/api/workshops?search=' + encodeURIComponent('(test)'));
  assert.equal(paren.body.count, 1);
  const bySkill = await api('GET', '/api/workshops?skillType=tailoring');
  assert.equal(bySkill.body.count, 0);
  const one = await api('GET', `/api/workshops/${ctx.w}`);
  assert.equal(one.body.data.seatsLeft, 2);
  const badId = await api('GET', '/api/workshops/123');
  assert.equal(badId.status, 400);
});

test('registration: duplicate, capacity, organizer blocked', async () => {
  const r1 = await api('POST', `/api/workshops/${ctx.w}/register`, { token: ctx.p1 });
  assert.equal(r1.status, 201);
  ctx.reg1 = r1.body.data._id;
  const again = await api('POST', `/api/workshops/${ctx.w}/register`, { token: ctx.p1 });
  assert.equal(again.status, 400);
  const r2 = await api('POST', `/api/workshops/${ctx.w}/register`, { token: ctx.p2 });
  assert.equal(r2.status, 201);
  const full = await api('POST', `/api/workshops/${ctx.w}/register`, { token: ctx.p3 });
  assert.equal(full.status, 400);
  assert.match(full.body.message, /full/);
  const asOrg = await api('POST', `/api/workshops/${ctx.w}/register`, { token: ctx.org });
  assert.equal(asOrg.status, 403);

  const details = await api('GET', `/api/workshops/${ctx.w}`, { token: ctx.p1 });
  assert.equal(details.body.data.myRegistration._id, ctx.reg1);
  const mine = await api('GET', '/api/workshops/my-registrations', { token: ctx.p1 });
  assert.equal(mine.body.count, 1);
  assert.equal(mine.body.data[0].workshop.title, 'Kheti (test)');
});

test('ownership: other organizer / participant blocked', async () => {
  const regs = await api('GET', `/api/workshops/${ctx.w}/registrations`, { token: ctx.org2 });
  assert.equal(regs.status, 403);
  const att = await api('PATCH', `/api/workshops/registrations/${ctx.reg1}/attendance`, { token: ctx.org2, body: { status: 'attended' } });
  assert.equal(att.status, 403);
  const edit = await api('PUT', `/api/workshops/${ctx.w}`, { token: ctx.org2, body: { title: 'hacked' } });
  assert.equal(edit.status, 403);
  const cancelOther = await api('DELETE', `/api/workshops/registrations/${ctx.reg1}`, { token: ctx.p2 });
  assert.equal(cancelOther.status, 403);

  const notes = await api('GET', '/api/notifications', { token: ctx.p1 });
  const readOther = await api('PATCH', `/api/notifications/${notes.body.data[0]._id}/read`, { token: ctx.p2 });
  assert.equal(readOther.status, 404);
});

test('organizer: registrations, attendance, summary, edit, notify', async () => {
  const regs = await api('GET', `/api/workshops/${ctx.w}/registrations`, { token: ctx.org });
  assert.equal(regs.body.count, 2);
  const att = await api('PATCH', `/api/workshops/registrations/${ctx.reg1}/attendance`, { token: ctx.org, body: { status: 'attended' } });
  assert.equal(att.status, 200);
  const badStatus = await api('PATCH', `/api/workshops/registrations/${ctx.reg1}/attendance`, { token: ctx.org, body: { status: 'x' } });
  assert.equal(badStatus.status, 400);
  const sum = await api('GET', `/api/workshops/${ctx.w}/attendance-summary`, { token: ctx.org });
  assert.deepEqual(
    { total: sum.body.data.total, attended: sum.body.data.attended, rate: sum.body.data.attendanceRate },
    { total: 2, attended: 1, rate: 50 }
  );

  const shrink = await api('PUT', `/api/workshops/${ctx.w}`, { token: ctx.org, body: { maxParticipants: 1 } });
  assert.equal(shrink.status, 400);
  const edit = await api('PUT', `/api/workshops/${ctx.w}`, { token: ctx.org, body: { title: 'Kheti v2', maxParticipants: 5, date: future(4) } });
  assert.equal(edit.status, 200);
  assert.equal(edit.body.data.title, 'Kheti v2');

  await new Promise((r) => setTimeout(r, 200)); // notifications are fire-and-forget
  const notes = await api('GET', '/api/notifications', { token: ctx.p2 });
  assert.ok(notes.body.data.some((n) => n.title === 'Workshop Updated'));
  const my = await api('GET', '/api/workshops/my', { token: ctx.org });
  assert.equal(my.body.data[0].registeredCount, 2);
});

test('cancel, notifications read-all, push token, delete workshop', async () => {
  const cancel = await api('DELETE', `/api/workshops/registrations/${ctx.reg1}`, { token: ctx.p1 });
  assert.equal(cancel.status, 200);
  const reRegister = await api('POST', `/api/workshops/${ctx.w}/register`, { token: ctx.p1 });
  assert.equal(reRegister.status, 201);

  const readAll = await api('PATCH', '/api/notifications/read-all', { token: ctx.p1 });
  assert.equal(readAll.status, 200);
  const notes = await api('GET', '/api/notifications', { token: ctx.p1 });
  assert.equal(notes.body.unread, 0);

  const tok = await api('POST', '/api/notifications/token', { token: ctx.p1, body: { pushToken: 'ExponentPushToken[test]' } });
  assert.equal(tok.status, 200);
  const del = await api('DELETE', '/api/notifications/token', { token: ctx.p1 });
  assert.equal(del.status, 200);

  const remove = await api('DELETE', `/api/workshops/${ctx.w}`, { token: ctx.org });
  assert.equal(remove.status, 200);
  const p2notes = await api('GET', '/api/notifications', { token: ctx.p2 });
  assert.ok(p2notes.body.data.some((n) => n.title === 'Workshop Cancelled'));
  const mine = await api('GET', '/api/workshops/my-registrations', { token: ctx.p2 });
  assert.equal(mine.body.count, 0);
});
