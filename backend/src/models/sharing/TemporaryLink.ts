
import mongoose, { Document as MongoDocument, Schema, Types } from "mongoose";

export interface ITemporaryLink extends MongoDocument {
  document: Types.ObjectId;
  tokenHash: string;

  createdBy: Types.ObjectId;
  expiresAt: Date;
  revokedAt?: Date;

  createdAt: Date;
}

const temporaryLinkSchema = new Schema<ITemporaryLink>(
  {
    document: {
      type: Schema.Types.ObjectId,
      ref: "Document",
      required: true,
      index: true,
    },

    tokenHash: { type: String, required: true, unique: true },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    expiresAt: { type: Date, required: true, index: true },
    revokedAt: Date,
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

temporaryLinkSchema.index({ document: 1, expiresAt: 1, revokedAt: 1 });

export default mongoose.model<ITemporaryLink>(
  "TemporaryLink",
  temporaryLinkSchema
);
