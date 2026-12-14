import { z } from 'zod';
import { ISSUE_SEVERITY_VALUES } from '../config/constants.js';

const subcategoryInputSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(2).max(100).optional(),
  defaultSeverity: z.enum(ISSUE_SEVERITY_VALUES).optional(),
  isActive: z.boolean().optional(),
});

export const createCategorySchema = z.object({
  name: z.string().trim().min(2, 'Category name is required').max(100),
  slug: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(400).optional(),
  icon: z.string().trim().max(50).optional(),
  color: z.string().trim().max(20).optional(),
  defaultSeverity: z.enum(ISSUE_SEVERITY_VALUES).optional(),
  subcategories: z.array(subcategoryInputSchema).optional(),
  displayOrder: z.number().int().optional(),
});

export const updateCategorySchema = createCategorySchema.partial().extend({
  isActive: z.boolean().optional(),
});

export const addSubcategorySchema = subcategoryInputSchema;
