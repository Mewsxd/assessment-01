
import mongoose, { Document as MongoDocument, Schema, Types } from "mongoose";

export interface IDocumentVersion extends MongoDocument {
  document: Types.ObjectId;
  versionNumber: number;

  storageName: string;
  storagePath: string;

  originalName: string;
  mimeType: string;
  size: number;
  checksum: string;

  uploadedBy: Types.ObjectId;
  createdAt: Date;
}

const documentVersionSchema = new Schema<IDocumentVersion>(
  {
    document: {
      type: Schema.Types.ObjectId,
      ref: "Document",
      required: true,
    },

    versionNumber: { type: Number, required: true, min: 1 },

    // Random server-generated filename, not the user's original filename.
    storageName: { type: String, required: true, unique: true },
    storagePath: { type: String, required: true },

    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true, min: 1, max: 5 * 1024 * 1024 },
    checksum: { type: String, required: true },

    uploadedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

documentVersionSchema.index(
  { document: 1, versionNumber: 1 },
  { unique: true }
);

documentVersionSchema.index({ document: 1, createdAt: -1 });

export default mongoose.model<IDocumentVersion>(
  "DocumentVersion",
  documentVersionSchema
);
