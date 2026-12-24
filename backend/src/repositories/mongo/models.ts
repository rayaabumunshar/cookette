import mongoose, { Schema, Types } from 'mongoose';

// Mongoose models for the five collections (guide section 3.4). Validation lives here so that
// bad data is rejected no matter which code path writes it; indexes enforce the uniqueness rules
// (one email, one save per user+recipe, one import per user+url) that raise DuplicateKeyError.

const ROLES = ['USER', 'ADMIN'] as const;
const STATUSES = ['PRIVATE', 'PUBLISHED'] as const;
const PLATFORMS = ['INSTAGRAM', 'TIKTOK', 'YOUTUBE', 'PINTEREST', 'FACEBOOK', 'OTHER'] as const;

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ---- documents (what `.lean()` returns) ----------------------------------------------------

export interface UserDoc {
  _id: Types.ObjectId;
  displayName: string;
  email: string;
  passwordHash: string;
  role: (typeof ROLES)[number];
  createdAt: Date;
}
export interface SessionDoc {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
}
export interface RecipeDoc {
  _id: Types.ObjectId;
  ownerId: Types.ObjectId;
  title: string;
  ingredients: string[];
  instructions: string;
  status: (typeof STATUSES)[number];
  publishedAt: Date | null;
  caption?: string | null;
  createdAt: Date;
  updatedAt: Date;
}
export interface SavedRecipeDoc {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  recipeId: Types.ObjectId;
  savedAt: Date;
}
export interface ImportedLinkDoc {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  url: string;
  sourcePlatform: (typeof PLATFORMS)[number];
  createdAt: Date;
}

// ---- schemas -------------------------------------------------------------------------------

const userSchema = new Schema<UserDoc>(
  {
    displayName: { type: String, required: true, trim: true, minlength: 1, maxlength: 60 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      match: EMAIL_PATTERN,
    },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ROLES, required: true, default: 'USER' },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
);
userSchema.index({ email: 1 }, { unique: true });

const sessionSchema = new Schema<SessionDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    // The hash is required: a session is inserted complete, in one write, with a preallocated _id.
    tokenHash: { type: String, required: true, minlength: 1 },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
  },
  { versionKey: false },
);
sessionSchema.index({ userId: 1 });

const recipeSchema = new Schema<RecipeDoc>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, minlength: 1, maxlength: 120 },
    ingredients: {
      type: [{ type: String, trim: true, minlength: 1, maxlength: 200 }],
      validate: {
        validator: (value: string[]) => value.length >= 1 && value.length <= 100,
        message: 'a recipe needs between 1 and 100 ingredients',
      },
    },
    instructions: { type: String, required: true, trim: true, minlength: 1, maxlength: 10000 },
    status: { type: String, enum: STATUSES, required: true, default: 'PRIVATE' },
    publishedAt: { type: Date, default: null },
    caption: { type: String, trim: true, maxlength: 500, default: null },
  },
  { timestamps: true, versionKey: false },
);
recipeSchema.index({ ownerId: 1, createdAt: -1 });
// Public feed: only PUBLISHED recipes, newest published first.
recipeSchema.index({ status: 1, publishedAt: -1 });

const savedRecipeSchema = new Schema<SavedRecipeDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    recipeId: { type: Schema.Types.ObjectId, ref: 'Recipe', required: true },
    savedAt: { type: Date, required: true, default: Date.now },
  },
  { versionKey: false },
);
savedRecipeSchema.index({ userId: 1, recipeId: 1 }, { unique: true });
savedRecipeSchema.index({ recipeId: 1 });

const importedLinkSchema = new Schema<ImportedLinkDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    url: { type: String, required: true, trim: true, minlength: 1, maxlength: 2048 },
    sourcePlatform: { type: String, enum: PLATFORMS, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
);
importedLinkSchema.index({ userId: 1, url: 1 }, { unique: true });

// ---- models --------------------------------------------------------------------------------

export const UserModel = mongoose.model<UserDoc>('User', userSchema);
export const SessionModel = mongoose.model<SessionDoc>('Session', sessionSchema);
export const RecipeModel = mongoose.model<RecipeDoc>('Recipe', recipeSchema);
export const SavedRecipeModel = mongoose.model<SavedRecipeDoc>('SavedRecipe', savedRecipeSchema);
export const ImportedLinkModel = mongoose.model<ImportedLinkDoc>(
  'ImportedLink',
  importedLinkSchema,
);

/** Builds every index. Unique-index violations are only enforced once this has finished. */
export async function ensureIndexes(): Promise<void> {
  await Promise.all(
    [UserModel, SessionModel, RecipeModel, SavedRecipeModel, ImportedLinkModel].map((m) =>
      m.init(),
    ),
  );
}
