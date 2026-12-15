import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { ensureDefaultCategories } from '../src/services/categoryService.js';
import { User } from '../src/models/User.js';
import { Issue } from '../src/models/Issue.js';
import { USER_ROLES } from '../src/config/constants.js';

let mongoServer;
let app;
let categories;
let adminToken;
let moderatorToken;

// Minimal valid 1x1 PNG buffer
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  mongoServer = await MongoMemoryServer.create();
  await connectDB(mongoServer.getUri());
  await ensureDefaultCategories();

  // Ensure indexes (including 2dsphere) are built
  await Issue.syncIndexes();

  await User.create({
    name: 'Super Admin',
    email: 'super@fixit.test',
    password: 'Password123!',
    role: USER_ROLES.SUPER_ADMIN,
  });

  await User.create({
    name: 'Moderator User',
    email: 'mod@fixit.test',
    password: 'Password123!',
    role: USER_ROLES.MODERATOR,
  });

  app = createApp();

  const catRes = await request(app).get('/api/categories');
  categories = catRes.body.data;

  const loginRes = await request(app)
    .post('/api/auth/login')
    .send({ email: 'super@fixit.test', password: 'Password123!' });
  adminToken = loginRes.body.data.token;

  const modLoginRes = await request(app)
    .post('/api/auth/login')
    .send({ email: 'mod@fixit.test', password: 'Password123!' });
  moderatorToken = modLoginRes.body.data.token;
});

afterAll(async () => {
  await disconnectDB();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('FixIt Backend API Workflows', () => {
  let publicIssueId;
  let publicRefId;
  let publicTrackToken;
  let anonIssueId;
  let roadsCategory;

  it('loads all 7 initial hierarchical categories', () => {
    expect(categories.length).toBeGreaterThanOrEqual(7);
    roadsCategory = categories.find((c) => c.slug === 'roads-transportation');
    expect(roadsCategory).toBeDefined();
    expect(roadsCategory.subcategories.length).toBeGreaterThan(0);
  });

  it('allows citizen issue submission without login with image upload and optional contact info', async () => {
    const res = await request(app)
      .post('/api/issues')
      .field('title', 'Deep pothole on Main Avenue')
      .field('description', 'Large pothole causing traffic slowdown and vehicle damage.')
      .field('categoryId', roadsCategory._id)
      .field('subcategory', 'Potholes')
      .field('latitude', '12.9716')
      .field('longitude', '77.5946')
      .field('street', 'Main Avenue')
      .field('locality', 'Central Ward')
      .field('landmark', 'Near City Library')
      .field('isAnonymous', 'false')
      .field('reporterName', 'Jane Citizen')
      .field('reporterContact', 'jane@example.com')
      .field('consentGiven', 'true')
      .attach('images', TINY_PNG, { filename: 'pothole.html', contentType: 'image/png' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.trackingCredentials.referenceId).toMatch(/^FIX-\d{4}-/);
    expect(res.body.data.trackingCredentials.trackingToken).toBeTruthy();
    expect(res.body.data.issue.images).toHaveLength(1);
    expect(res.body.data.issue.images[0].url).toMatch(/\.png$/);
    expect(res.body.data.issue.reporter).toBeUndefined();

    publicIssueId = res.body.data.issue._id;
    publicRefId = res.body.data.trackingCredentials.referenceId;
    publicTrackToken = res.body.data.trackingCredentials.trackingToken;
  });

  it('rejects file content that does not match its declared image MIME type', async () => {
    const res = await request(app)
      .post('/api/issues')
      .field('title', 'Spoofed image upload')
      .field('description', 'This upload declares an image MIME type but contains HTML.')
      .field('categoryId', roadsCategory._id)
      .field('subcategory', 'Potholes')
      .field('latitude', '12.9716')
      .field('longitude', '77.5946')
      .field('locality', 'Central Ward')
      .attach('images', Buffer.from('<script>alert(1)</script>'), {
        filename: 'payload.png',
        contentType: 'image/png',
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/content does not match/);
  });

  it('allows anonymous issue submission without storing personal info', async () => {
    const res = await request(app)
      .post('/api/issues')
      .send({
        title: 'Exposed electrical wire near park gate',
        description: 'Live wire hanging low near the children park entrance.',
        categoryId: categories.find((c) => c.slug === 'electricity-lighting')._id,
        subcategory: 'Exposed electrical wires',
        latitude: 12.975,
        longitude: 77.601,
        locality: 'East Park',
        isAnonymous: true,
        reporterName: 'Should Not Be Stored',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.issue.isAnonymous).toBe(true);
    expect(res.body.data.issue.priority).toBe('Critical');
    anonIssueId = res.body.data.issue._id;

    // Even admin view must not expose reporter identity for anonymous reports
    const adminRes = await request(app)
      .get(`/api/admin/issues/${anonIssueId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminRes.status).toBe(200);
    expect(adminRes.body.data.issue.reporter).toBeUndefined();
  });

  it('rejects invalid location coordinates', async () => {
    const res = await request(app)
      .post('/api/issues')
      .send({
        title: 'Invalid coordinates test',
        description: 'Testing latitude bounds validation on backend.',
        categoryId: roadsCategory._id,
        subcategory: 'Potholes',
        latitude: 120,
        longitude: 77.5,
        locality: 'Test Ward',
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('detects geographic duplicate issues within radius', async () => {
    const res = await request(app)
      .post('/api/issues/check-duplicates')
      .send({
        categoryId: roadsCategory._id,
        subcategory: 'Potholes',
        latitude: 12.9717,
        longitude: 77.5947,
        radiusMeters: 300,
      });

    expect(res.status).toBe(200);
    expect(res.body.data.hasPotentialDuplicates).toBe(true);
    expect(res.body.data.duplicates.length).toBeGreaterThanOrEqual(1);
  });

  it('filters public issues by category and subcategory', async () => {
    const res = await request(app).get(
      `/api/issues?category=${roadsCategory._id}&subcategory=Potholes`
    );
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].subcategory).toBe('Potholes');
  });

  it('prevents duplicate upvotes from the same voter', async () => {
    const first = await request(app)
      .post(`/api/issues/${publicIssueId}/upvote`)
      .set('x-voter-token', 'voter-session-123');
    expect(first.status).toBe(200);
    expect(first.body.data.upvotes).toBe(1);

    const second = await request(app)
      .post(`/api/issues/${publicIssueId}/upvote`)
      .set('x-voter-token', 'voter-session-123');
    expect(second.status).toBe(409);
  });

  it('allows secure citizen tracking with referenceId and trackingToken', async () => {
    const invalid = await request(app)
      .post('/api/issues/track')
      .send({ referenceId: publicRefId, trackingToken: 'wrong-token-1234' });
    expect(invalid.status).toBe(403);

    const valid = await request(app)
      .post('/api/issues/track')
      .send({ referenceId: publicRefId, trackingToken: publicTrackToken });
    expect(valid.status).toBe(200);
    expect(valid.body.data.issue.referenceId).toBe(publicRefId);
    expect(valid.body.data.activities.length).toBeGreaterThanOrEqual(1);
  });

  it('enforces admin authentication and role-based access control', async () => {
    const unauth = await request(app).get('/api/admin/overview');
    expect(unauth.status).toBe(401);

    const modCreateAdmin = await request(app)
      .post('/api/auth/register-admin')
      .set('Authorization', `Bearer ${moderatorToken}`)
      .send({
        name: 'New Admin',
        email: 'newadmin@fixit.test',
        password: 'Password123!',
      });
    expect(modCreateAdmin.status).toBe(403);
  });

  it('enforces valid status transitions, assignment, resolution evidence, and dashboard stats', async () => {
    // Invalid jump: Reported -> Resolved directly should fail
    const badJump = await request(app)
      .patch(`/api/admin/issues/${publicIssueId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Resolved' });
    expect(badJump.status).toBe(400);

    // Valid: Reported -> Verified
    const verify = await request(app)
      .patch(`/api/admin/issues/${publicIssueId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Verified', note: 'Verified via street inspection' });
    expect(verify.status).toBe(200);
    expect(verify.body.data.status).toBe('Verified');

    // Assign -> moves to Assigned
    const assign = await request(app)
      .patch(`/api/admin/issues/${publicIssueId}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ team: 'Road Crew B', assigneeName: 'Alex' });
    expect(assign.status).toBe(200);
    expect(assign.body.data.status).toBe('Assigned');

    // Assigned -> In Progress
    const inProg = await request(app)
      .patch(`/api/admin/issues/${publicIssueId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'In Progress' });
    expect(inProg.status).toBe(200);

    // Upload resolution evidence & mark Resolved
    const resolve = await request(app)
      .post(`/api/admin/issues/${publicIssueId}/resolution-evidence`)
      .set('Authorization', `Bearer ${adminToken}`)
      .field('notes', 'Pothole filled and resurfaced.')
      .field('markResolved', 'true')
      .attach('images', TINY_PNG, { filename: 'fixed.png', contentType: 'image/png' });

    expect(resolve.status).toBe(200);
    expect(resolve.body.data.status).toBe('Resolved');
    expect(resolve.body.data.resolutionEvidence.images).toHaveLength(1);

    // Check dashboard overview counts
    const overview = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(overview.status).toBe(200);
    expect(overview.body.data.total).toBe(2);
    expect(overview.body.data.finished).toBe(1);
    expect(overview.body.data.unfinished).toBe(1);
  });
});
