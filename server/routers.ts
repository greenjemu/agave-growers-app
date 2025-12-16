import { z } from "zod";
import { COOKIE_NAME } from "../shared/const.js";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import * as db from "./db";
import { storagePut } from "./storage";

function randomSuffix() {
  return Math.random().toString(36).substring(2, 10);
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // User profile
  user: router({
    getProfile: publicProcedure
      .input(z.object({ userId: z.number() }))
      .query(async ({ input }) => {
        const user = await db.getUserById(input.userId);
        if (!user) return null;
        return {
          id: user.id,
          name: user.name,
          avatarUrl: user.avatarUrl,
          bio: user.bio,
          createdAt: user.createdAt,
        };
      }),

    updateProfile: protectedProcedure
      .input(z.object({
        name: z.string().min(1).max(100).optional(),
        bio: z.string().max(500).optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        await db.updateUserProfile(ctx.user.id, input);
        return { success: true };
      }),

    uploadAvatar: protectedProcedure
      .input(z.object({ base64: z.string() }))
      .mutation(async ({ ctx, input }) => {
        const buffer = Buffer.from(input.base64, "base64");
        const fileKey = `avatars/${ctx.user.id}-${randomSuffix()}.jpg`;
        const { url } = await storagePut(fileKey, buffer, "image/jpeg");
        await db.updateUserProfile(ctx.user.id, { avatarUrl: url });
        return { url };
      }),
  }),

  // Posts
  posts: router({
    feed: publicProcedure
      .input(z.object({ limit: z.number().default(20), offset: z.number().default(0) }).optional())
      .query(async ({ input, ctx }) => {
        const { limit = 20, offset = 0 } = input || {};
        const postsData = await db.getFeedPosts(limit, offset);
        
        // Get user info for each post
        const postsWithUser = await Promise.all(
          postsData.map(async (post) => {
            const user = await db.getUserById(post.userId);
            const isLiked = ctx.user ? await db.isPostLikedByUser(post.id, ctx.user.id) : false;
            return {
              ...post,
              user: user ? { id: user.id, name: user.name, avatarUrl: user.avatarUrl } : null,
              isLiked,
            };
          })
        );
        
        return postsWithUser;
      }),

    byUser: publicProcedure
      .input(z.object({ userId: z.number(), limit: z.number().default(20), offset: z.number().default(0) }))
      .query(async ({ input }) => {
        return db.getUserPosts(input.userId, input.limit, input.offset);
      }),

    search: publicProcedure
      .input(z.object({ variety: z.string(), limit: z.number().default(20), offset: z.number().default(0) }))
      .query(async ({ input, ctx }) => {
        const postsData = await db.searchPosts(input.variety, input.limit, input.offset);
        
        const postsWithUser = await Promise.all(
          postsData.map(async (post) => {
            const user = await db.getUserById(post.userId);
            const isLiked = ctx.user ? await db.isPostLikedByUser(post.id, ctx.user.id) : false;
            return {
              ...post,
              user: user ? { id: user.id, name: user.name, avatarUrl: user.avatarUrl } : null,
              isLiked,
            };
          })
        );
        
        return postsWithUser;
      }),

    getById: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input, ctx }) => {
        const post = await db.getPostById(input.id);
        if (!post) return null;
        
        const user = await db.getUserById(post.userId);
        const isLiked = ctx.user ? await db.isPostLikedByUser(post.id, ctx.user.id) : false;
        const commentsData = await db.getPostComments(post.id);
        
        const commentsWithUser = await Promise.all(
          commentsData.map(async (comment) => {
            const commentUser = await db.getUserById(comment.userId);
            return {
              ...comment,
              user: commentUser ? { id: commentUser.id, name: commentUser.name, avatarUrl: commentUser.avatarUrl } : null,
            };
          })
        );
        
        return {
          ...post,
          user: user ? { id: user.id, name: user.name, avatarUrl: user.avatarUrl } : null,
          isLiked,
          comments: commentsWithUser,
        };
      }),

    create: protectedProcedure
      .input(z.object({
        imageBase64: z.string(),
        variety: z.string().max(255).optional(),
        description: z.string().max(2000).optional(),
        needsAdvice: z.number().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const buffer = Buffer.from(input.imageBase64, "base64");
        const fileKey = `posts/${ctx.user.id}-${Date.now()}-${randomSuffix()}.jpg`;
        const { url } = await storagePut(fileKey, buffer, "image/jpeg");
        
        const postId = await db.createPost({
          userId: ctx.user.id,
          imageUrl: url,
          variety: input.variety,
          description: input.description,
          needsAdvice: input.needsAdvice || 0,
        });
        
        return { id: postId, imageUrl: url };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const post = await db.getPostById(input.id);
        if (!post || post.userId !== ctx.user.id) {
          throw new Error("Not authorized");
        }
        await db.deletePost(input.id);
        return { success: true };
      }),

    toggleLike: protectedProcedure
      .input(z.object({ postId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const isLiked = await db.toggleLike(input.postId, ctx.user.id);
        return { isLiked };
      }),

    addComment: protectedProcedure
      .input(z.object({ postId: z.number(), content: z.string().min(1).max(1000) }))
      .mutation(async ({ ctx, input }) => {
        const commentId = await db.createComment({
          postId: input.postId,
          userId: ctx.user.id,
          content: input.content,
        });
        return { id: commentId };
      }),

    consultations: publicProcedure
      .query(async ({ ctx }) => {
        if (!ctx.user || ctx.user.role !== "admin") {
          return [];
        }
        
        const posts = await db.getConsultationPosts();
        
        const postsWithUser = await Promise.all(
          posts.map(async (post) => {
            const user = await db.getUserById(post.userId);
            return {
              ...post,
              userName: user?.name || "Unknown",
              userEmail: user?.email || "Unknown",
            };
          })
        );
        
        return postsWithUser;
      }),
  }),

  // Messages
  messages: router({
    conversations: protectedProcedure.query(async ({ ctx }) => {
      const convs = await db.getUserConversations(ctx.user.id);
      
      const convsWithDetails = await Promise.all(
        convs.map(async (conv) => {
          const otherUserId = conv.user1Id === ctx.user.id ? conv.user2Id : conv.user1Id;
          const otherUser = await db.getUserById(otherUserId);
          const msgs = await db.getConversationMessages(conv.id, 1, 0);
          const lastMessage = msgs[0] || null;
          
          return {
            id: conv.id,
            otherUser: otherUser ? { id: otherUser.id, name: otherUser.name, avatarUrl: otherUser.avatarUrl } : null,
            lastMessage: lastMessage ? { content: lastMessage.content, createdAt: lastMessage.createdAt, isRead: lastMessage.isRead } : null,
            lastMessageAt: conv.lastMessageAt,
          };
        })
      );
      
      return convsWithDetails;
    }),

    getMessages: protectedProcedure
      .input(z.object({ conversationId: z.number(), limit: z.number().default(50), offset: z.number().default(0) }))
      .query(async ({ ctx, input }) => {
        await db.markMessagesAsRead(input.conversationId, ctx.user.id);
        return db.getConversationMessages(input.conversationId, input.limit, input.offset);
      }),

    startConversation: protectedProcedure
      .input(z.object({ userId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        if (input.userId === ctx.user.id) {
          throw new Error("Cannot start conversation with yourself");
        }
        const conversationId = await db.getOrCreateConversation(ctx.user.id, input.userId);
        return { conversationId };
      }),

    send: protectedProcedure
      .input(z.object({
        conversationId: z.number(),
        content: z.string().min(1).max(2000),
        imageBase64: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        let imageUrl: string | undefined;
        
        if (input.imageBase64) {
          const buffer = Buffer.from(input.imageBase64, "base64");
          const fileKey = `messages/${ctx.user.id}-${Date.now()}-${randomSuffix()}.jpg`;
          const { url } = await storagePut(fileKey, buffer, "image/jpeg");
          imageUrl = url;
        }
        
        const messageId = await db.createMessage({
          conversationId: input.conversationId,
          senderId: ctx.user.id,
          content: input.content,
          imageUrl,
        });
        
        return { id: messageId };
      }),

    unreadCount: protectedProcedure.query(async ({ ctx }) => {
      return db.getUnreadMessageCount(ctx.user.id);
    }),
  }),
});

export type AppRouter = typeof appRouter;
