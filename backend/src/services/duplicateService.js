import mongoose from 'mongoose';
import { Issue } from '../models/Issue.js';
import { env } from '../config/env.js';
import { UNRESOLVED_STATUSES } from '../config/constants.js';

export async function findPotentialDuplicates({
  categoryId,
  subcategory,
  latitude,
  longitude,
  radiusMeters = env.duplicateRadiusMeters,
}) {
  if (!mongoose.Types.ObjectId.isValid(categoryId)) {
    return [];
  }

  const query = {
    category: new mongoose.Types.ObjectId(categoryId),
    status: { $in: UNRESOLVED_STATUSES },
    location: {
      $nearSphere: {
        $geometry: {
          type: 'Point',
          coordinates: [Number(longitude), Number(latitude)],
        },
        $maxDistance: Number(radiusMeters),
      },
    },
  };

  if (subcategory) {
    query.subcategory = subcategory;
  }

  const matches = await Issue.find(query)
    .select('referenceId title categoryName subcategory status priority upvotes address createdAt location images')
    .limit(5)
    .lean();

  return matches;
}
