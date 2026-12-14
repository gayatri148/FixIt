import mongoose from 'mongoose';

const voteSchema = new mongoose.Schema(
  {
    issue: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Issue',
      required: true,
      index: true,
    },
    voterHash: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

voteSchema.index({ issue: 1, voterHash: 1 }, { unique: true });

export const Vote = mongoose.model('Vote', voteSchema);
