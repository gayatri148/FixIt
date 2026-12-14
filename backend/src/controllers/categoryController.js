import * as categoryService from '../services/categoryService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function getCategories(req, res, next) {
  try {
    const includeInactive = req.query.includeInactive === 'true';
    const categories = await categoryService.listCategories({ includeInactive });
    return sendSuccess(res, { data: categories });
  } catch (err) {
    return next(err);
  }
}

export async function getCategoriesWithStats(_req, res, next) {
  try {
    const categories = await categoryService.listCategoriesWithStats();
    return sendSuccess(res, { data: categories });
  } catch (err) {
    return next(err);
  }
}

export async function createCategory(req, res, next) {
  try {
    const category = await categoryService.createCategory(req.body);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Category created successfully',
      data: category,
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateCategory(req, res, next) {
  try {
    const category = await categoryService.updateCategory(req.params.id, req.body);
    return sendSuccess(res, {
      message: 'Category updated successfully',
      data: category,
    });
  } catch (err) {
    return next(err);
  }
}

export async function addSubcategory(req, res, next) {
  try {
    const category = await categoryService.addSubcategory(req.params.id, req.body);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Subcategory added successfully',
      data: category,
    });
  } catch (err) {
    return next(err);
  }
}
