import { mutation, query } from './_generated/server';
import { v } from 'convex/values';

export const list = query({
  handler: async (ctx) => {
    const docs = await ctx.db.query('players').collect();
    return docs.map((p) => ({
      id: p._id as string,
      name: p.name,
      profile_customization: p.profile_customization ?? null,
    }));
  },
});

export const add = mutation({
  args: { name: v.string() },
  handler: async (ctx, { name }) => {
    const id = await ctx.db.insert('players', { name });
    return { id: id as string, name };
  },
});

export const updateName = mutation({
  args: { id: v.id('players'), name: v.string() },
  handler: async (ctx, { id, name }) => {
    await ctx.db.patch(id, { name });
  },
});

export const updateProfile = mutation({
  args: {
    id: v.id('players'),
    profile_customization: v.object({
      avatar_url: v.optional(v.string()),
      crop_x: v.optional(v.number()),
      crop_y: v.optional(v.number()),
      crop_scale: v.optional(v.number()),
      img_w: v.optional(v.number()),
      img_h: v.optional(v.number()),
    }),
  },
  handler: async (ctx, { id, profile_customization }) => {
    await ctx.db.patch(id, { profile_customization });
  },
});

export const remove = mutation({
  args: { id: v.id('players') },
  handler: async (ctx, { id }) => {
    await ctx.db.delete(id);
  },
});
