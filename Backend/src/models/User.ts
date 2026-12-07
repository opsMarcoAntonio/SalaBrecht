import { Schema, model } from 'mongoose';

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    bio: { type: String, default: '' },
    avatarUrl: { type: String, default: null },
    favorites: {
      type: [{ type: String, ref: 'Movie' }],
      default: [],
      validate: [
        {
          validator: (arr: string[]) => arr.length <= 4,
          message: 'A lista de favoritos pode conter no máximo 4 filmes.',
        },
        {
          validator: (arr: string[]) => new Set(arr).size === arr.length,
          message: 'Não é permitido repetir filmes na lista de favoritos.',
        },
      ],
    },
  },
  { timestamps: true }
);

export const User = model('User', userSchema);