
import mongoose, { Document as MongoDocument, Schema, Types } from "mongoose";

export enum AccessLevel {
  VIEW = "view",
  EDIT = "edit",
}

export interface IUserGrant {
  userId: Types.ObjectId;
  access: AccessLevel;
  grantedBy: Types.ObjectId;
  grantedAt: Date;
}

export interface IGroupGrant {
  groupId: Types.ObjectId;
  access: AccessLevel;
  grantedBy: Types.ObjectId;
  grantedAt: Date;
}

export interface IDocument extends MongoDocument {
  name: string;
  originalName: string;
  mimeType: string;
  extension: string;
  size: number;
  trashCollaborators: mongoose.Types.ObjectId[];
  owner: Types.ObjectId;

  directGrants: IUserGrant[];
  groupGrants: IGroupGrant[];

  currentVersion: number;
  versionCount: number;

  isDeleted: boolean;
  deletedAt?: Date;
  deletedBy?: Types.ObjectId;
  purgeAt?: Date;

  createdAt: Date;
  updatedAt: Date;
}

const userGrantSchema = new Schema<IUserGrant>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    access: { type: String, enum: Object.values(AccessLevel), required: true },
    grantedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    grantedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const groupGrantSchema = new Schema<IGroupGrant>(
  {
    groupId: { type: Schema.Types.ObjectId, ref: "Group", required: true },
    access: { type: String, enum: Object.values(AccessLevel), required: true },
    grantedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    grantedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const documentSchema = new Schema<IDocument>(
  {
    name: { type: String, required: true, trim: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    extension: { type: String, required: true, lowercase: true },
    size: { type: Number, required: true, min: 1, max: 5 * 1024 * 1024 },

    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    directGrants: { type: [userGrantSchema], default: [] },
    groupGrants: { type: [groupGrantSchema], default: [] },
    trashCollaborators: [{
  type: Schema.Types.ObjectId,
  ref: "User",
  default: [],
}],
    currentVersion: { type: Number, default: 1 },
    versionCount: { type: Number, default: 1 },

    isDeleted: { type: Boolean, default: false, index: true },
    deletedAt: Date,
    deletedBy: { type: Schema.Types.ObjectId, ref: "User" },
    purgeAt: Date,
  },
  { timestamps: true }
);

// Used for owner listings and filtering.
documentSchema.index({ owner: 1, isDeleted: 1, updatedAt: -1 });

// Supports finding documents shared directly with a user.
documentSchema.index({ "directGrants.userId": 1, isDeleted: 1 });

// Supports finding documents shared with groups.
documentSchema.index({ "groupGrants.groupId": 1, isDeleted: 1 });

// Supports filename search.
documentSchema.index({ name: "text", originalName: "text" });

export default mongoose.model<IDocument>("Document", documentSchema);
