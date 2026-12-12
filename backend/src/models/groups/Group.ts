
import mongoose, { Document as MongoDocument, Schema, Types } from "mongoose";

export interface IGroup extends MongoDocument {
  name: string;
  description?: string;
  members: Types.ObjectId[];
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const groupSchema = new Schema<IGroup>(
  {
    name: { type: String, required: true, trim: true, unique: true },
    description: { type: String, trim: true },

    members: [{
      type: Schema.Types.ObjectId,
      ref: "User",
    }],

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

groupSchema.index({ members: 1 });

export default mongoose.model<IGroup>("Group", groupSchema);
