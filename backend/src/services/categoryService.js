import { Category } from '../models/Category.js';
import { Issue } from '../models/Issue.js';
import { AppError } from '../utils/AppError.js';
import { INITIAL_CATEGORIES } from '../config/constants.js';

function toSlug(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function ensureDefaultCategories() {
  const count = await Category.countDocuments();
  if (count > 0) return;

  const docs = INITIAL_CATEGORIES.map((cat, index) => ({
    ...cat,
    displayOrder: index + 1,
  }));
  await Category.insertMany(docs);
}

export async function listCategories({ includeInactive = false } = {}) {
  const filter = includeInactive ? {} : { isActive: true };
  return Category.find(filter).sort({ displayOrder: 1, name: 1 }).lean();
}

export async function listCategoriesWithStats() {
  const [categories, counts] = await Promise.all([
    Category.find().sort({ displayOrder: 1, name: 1 }).lean(),
    Issue.aggregate([
      {
        $group: {
          _id: '$category',
          total: { $sum: 1 },
          resolved: {
            $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] },
          },
          ongoing: {
            $sum: { $cond: [{ $in: ['$status', ['Assigned', 'In Progress']] }, 1, 0] },
          },
          unfinished: {
            $sum: { $cond: [{ $in: ['$status', ['Reported', 'Verified']] }, 1, 0] },
          },
          rejected: {
            $sum: { $cond: [{ $eq: ['$status', 'Rejected'] }, 1, 0] },
          },
        },
      },
    ]),
  ]);

  const countMap = new Map(counts.map((c) => [String(c._id), c]));

  return categories.map((cat) => {
    const stats = countMap.get(String(cat._id)) || {
      total: 0,
      resolved: 0,
      ongoing: 0,
      unfinished: 0,
      rejected: 0,
    };
    return {
      ...cat,
      stats: {
        total: stats.total,
        resolved: stats.resolved,
        ongoing: stats.ongoing,
        unfinished: stats.unfinished,
        rejected: stats.rejected,
      },
    };
  });
}

export async function createCategory(payload) {
  const slug = payload.slug ? toSlug(payload.slug) : toSlug(payload.name);
  const existing = await Category.findOne({ $or: [{ name: payload.name }, { slug }] });
  if (existing) {
    throw new AppError('A category with this name or slug already exists.', 409);
  }

  const subcategories = (payload.subcategories || []).map((sub) => ({
    name: sub.name,
    slug: sub.slug ? toSlug(sub.slug) : toSlug(sub.name),
    defaultSeverity: sub.defaultSeverity || payload.defaultSeverity || 'Medium',
    isActive: sub.isActive ?? true,
  }));

  return Category.create({
    ...payload,
    slug,
    subcategories,
  });
}

export async function updateCategory(categoryId, payload) {
  const category = await Category.findById(categoryId);
  if (!category) {
    throw new AppError('Category not found.', 404);
  }

  if (payload.name !== undefined) category.name = payload.name;
  if (payload.slug !== undefined) category.slug = toSlug(payload.slug);
  if (payload.description !== undefined) category.description = payload.description;
  if (payload.icon !== undefined) category.icon = payload.icon;
  if (payload.color !== undefined) category.color = payload.color;
  if (payload.defaultSeverity !== undefined) category.defaultSeverity = payload.defaultSeverity;
  if (payload.isActive !== undefined) category.isActive = payload.isActive;
  if (payload.displayOrder !== undefined) category.displayOrder = payload.displayOrder;

  if (Array.isArray(payload.subcategories)) {
    category.subcategories = payload.subcategories.map((sub) => ({
      name: sub.name,
      slug: sub.slug ? toSlug(sub.slug) : toSlug(sub.name),
      defaultSeverity: sub.defaultSeverity || category.defaultSeverity,
      isActive: sub.isActive ?? true,
    }));
  }

  await category.save();
  return category;
}

export async function addSubcategory(categoryId, payload) {
  const category = await Category.findById(categoryId);
  if (!category) {
    throw new AppError('Category not found.', 404);
  }

  const slug = payload.slug ? toSlug(payload.slug) : toSlug(payload.name);
  const duplicate = category.subcategories.some(
    (sub) => sub.slug === slug || sub.name.toLowerCase() === payload.name.toLowerCase()
  );
  if (duplicate) {
    throw new AppError('Subcategory already exists in this category.', 409);
  }

  category.subcategories.push({
    name: payload.name,
    slug,
    defaultSeverity: payload.defaultSeverity || category.defaultSeverity,
    isActive: payload.isActive ?? true,
  });

  await category.save();
  return category;
}
