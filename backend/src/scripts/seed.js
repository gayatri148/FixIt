import { connectDB, disconnectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Category } from '../models/Category.js';
import { Issue } from '../models/Issue.js';
import { Activity } from '../models/Activity.js';
import { ensureDefaultCategories } from '../services/categoryService.js';
import { USER_ROLES, ISSUE_STATUS } from '../config/constants.js';
import { generateReferenceId, generateTrackingToken, hashToken } from '../utils/tokens.js';
import { calculateDueDate, computePriorityScore } from '../services/priorityService.js';

async function seed() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword || adminPassword.length < 12) {
    throw new Error('Set SEED_ADMIN_EMAIL and a SEED_ADMIN_PASSWORD of at least 12 characters before seeding.');
  }

  await connectDB();
  console.log('Connected to MongoDB. Seeding FixIt database...');

  await ensureDefaultCategories();
  const categories = await Category.find().lean();
  const catBySlug = new Map(categories.map((c) => [c.slug, c]));

  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: 'Civic Operations Admin',
      email: adminEmail,
      password: adminPassword,
      role: USER_ROLES.SUPER_ADMIN,
      department: 'Municipal Operations Center',
    });
    console.log(`Created admin user: ${adminEmail}`);
  }

  const issueCount = await Issue.countDocuments();
  if (issueCount === 0) {
    const sampleData = [
      {
        title: 'Large pothole near Central Market intersection',
        description: 'Deep pothole in the middle lane causing vehicles to swerve dangerously during evening rush hour.',
        catSlug: 'roads-transportation',
        subcategory: 'Potholes',
        severity: 'High',
        status: ISSUE_STATUS.IN_PROGRESS,
        coords: [77.5946, 12.9716],
        street: 'MG Road',
        locality: 'Central Market',
        landmark: 'Opposite Metro Gate 2',
        upvotes: 14,
        isAnonymous: false,
        team: 'Road Maintenance Unit A',
      },
      {
        title: 'Broken streetlights along Lakeview Avenue',
        description: 'Four consecutive LED streetlights have been out for 5 nights, making the pedestrian crossing unsafe.',
        catSlug: 'electricity-lighting',
        subcategory: 'Broken streetlights',
        severity: 'High',
        status: ISSUE_STATUS.VERIFIED,
        coords: [77.6012, 12.9752],
        street: 'Lakeview Avenue',
        locality: 'Indiranagar',
        landmark: 'Near Community Park',
        upvotes: 9,
        isAnonymous: true,
      },
      {
        title: 'Overflowing garbage bins behind Bus Terminal',
        description: 'Municipal waste bins have not been cleared in 4 days and waste is spilling onto the sidewalk.',
        catSlug: 'waste-management-sanitation',
        subcategory: 'Overflowing garbage bins',
        severity: 'Medium',
        status: ISSUE_STATUS.REPORTED,
        coords: [77.5891, 12.9685],
        street: 'Station Road',
        locality: 'Majestic',
        landmark: 'Behind Bay 4',
        upvotes: 6,
        isAnonymous: false,
      },
      {
        title: 'Main water pipeline leakage flooding footpath',
        description: 'Clean drinking water is gushing from a cracked valve near the school entrance.',
        catSlug: 'water-supply-drainage',
        subcategory: 'Broken pipelines',
        severity: 'Critical',
        status: ISSUE_STATUS.RESOLVED,
        coords: [77.6105, 12.9642],
        street: '4th Cross',
        locality: 'Koramangala',
        landmark: 'St. Mary School Gate',
        upvotes: 22,
        isAnonymous: false,
        resolvedNotes: 'Replaced damaged 6-inch valve and pressure-tested line.',
      },
      {
        title: 'Open manhole on pedestrian walkway',
        description: 'Manhole cover is missing on a busy walkway. Immediate hazard for pedestrians and children.',
        catSlug: 'environment-public-safety',
        subcategory: 'Open manholes',
        severity: 'Critical',
        status: ISSUE_STATUS.ASSIGNED,
        coords: [77.5822, 12.9794],
        street: 'Park Street',
        locality: 'Malleshwaram',
        landmark: 'Near 8th Cross Bus Stop',
        upvotes: 18,
        isAnonymous: true,
        team: 'Emergency Safety Squad',
      },
      {
        title: 'Damaged bus shelter roof and seating',
        description: 'Corrugated roof sheet is loose and two metal benches are broken at the neighborhood stop.',
        catSlug: 'public-infrastructure',
        subcategory: 'Broken bus stops',
        severity: 'Medium',
        status: ISSUE_STATUS.REPORTED,
        coords: [77.5754, 12.9611],
        street: 'Outer Ring Road',
        locality: 'Jayanagar',
        landmark: 'South End Circle',
        upvotes: 4,
        isAnonymous: false,
      },
    ];

    for (const item of sampleData) {
      const cat = catBySlug.get(item.catSlug);
      if (!cat) continue;
      const createdAt = new Date(Date.now() - Math.floor(Math.random() * 10) * 86400000);
      const dueAt = calculateDueDate(item.severity, createdAt);
      const { score, suggestedPriority } = computePriorityScore({
        severity: item.severity,
        upvotes: item.upvotes,
        createdAt,
        dueAt,
        status: item.status,
      });

      const refId = generateReferenceId();
      const rawToken = generateTrackingToken();

      const issue = await Issue.create({
        referenceId: refId,
        trackingTokenHash: hashToken(rawToken),
        title: item.title,
        description: item.description,
        category: cat._id,
        categoryName: cat.name,
        subcategory: item.subcategory,
        status: item.status,
        severity: item.severity,
        priority: suggestedPriority,
        priorityScore: score,
        location: { type: 'Point', coordinates: item.coords },
        address: {
          street: item.street,
          locality: item.locality,
          landmark: item.landmark,
          formattedAddress: `${item.street}, ${item.locality}`,
        },
        isAnonymous: item.isAnonymous,
        upvotes: item.upvotes,
        dueAt,
        createdAt,
        verifiedAt: item.status !== ISSUE_STATUS.REPORTED ? new Date(createdAt.getTime() + 3600000) : null,
        resolvedAt: item.status === ISSUE_STATUS.RESOLVED ? new Date() : null,
        assignedTo: item.team
          ? { team: item.team, assignedBy: admin._id, assignedAt: new Date() }
          : undefined,
        resolutionEvidence: item.resolvedNotes
          ? { notes: item.resolvedNotes, resolvedAt: new Date(), resolvedBy: admin._id, images: [] }
          : undefined,
      });

      await Activity.create({
        issue: issue._id,
        action: 'REPORTED',
        toStatus: ISSUE_STATUS.REPORTED,
        message: item.isAnonymous ? 'Issue reported anonymously.' : 'Issue reported by citizen.',
        actorLabel: item.isAnonymous ? 'Anonymous Citizen' : 'Citizen',
        createdAt,
      });

      if (item.status === ISSUE_STATUS.RESOLVED) {
        await Activity.create({
          issue: issue._id,
          action: 'RESOLVED',
          fromStatus: ISSUE_STATUS.IN_PROGRESS,
          toStatus: ISSUE_STATUS.RESOLVED,
          message: item.resolvedNotes,
          performedBy: admin._id,
          actorLabel: `${admin.name} (${admin.role})`,
        });
      }
    }
    console.log('Seeded 6 sample civic issues.');
  }

  await disconnectDB();
  console.log('Seed complete.');
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
