import { describe, expect, it, beforeAll, afterAll } from "vitest";
import { getDb } from "../server/db";
import * as schema from "../drizzle/schema";
import { eq } from "drizzle-orm";

describe("Posts API", () => {
  let testUserId: number;
  let db: Awaited<ReturnType<typeof getDb>>;

  beforeAll(async () => {
    db = await getDb();
    if (!db) {
      throw new Error("Database connection failed");
    }
    // Create a test user
    const result = await db
      .insert(schema.users)
      .values({
        openId: "test-posts-user-" + Date.now(),
        name: "Test Posts User",
        email: "testposts@example.com",
        loginMethod: "test",
        lastSignedIn: new Date(),
      })
      .$returningId();
    testUserId = result[0].id;
  });

  afterAll(async () => {
    // Clean up test data
    if (db && testUserId) {
      await db.delete(schema.posts).where(eq(schema.posts.userId, testUserId));
      await db.delete(schema.users).where(eq(schema.users.id, testUserId));
    }
  });

  it("should create a post", async () => {
    if (!db) throw new Error("Database not connected");
    
    const result = await db
      .insert(schema.posts)
      .values({
        userId: testUserId,
        imageUrl: "https://example.com/test-image.jpg",
        variety: "チタノタ",
        description: "テスト投稿です",
      })
      .$returningId();

    const postId = result[0].id;
    
    // Fetch the created post
    const [post] = await db
      .select()
      .from(schema.posts)
      .where(eq(schema.posts.id, postId));

    expect(post).toBeDefined();
    expect(post.userId).toBe(testUserId);
    expect(post.variety).toBe("チタノタ");
    expect(post.description).toBe("テスト投稿です");
    expect(post.imageUrl).toBe("https://example.com/test-image.jpg");
  });

  it("should retrieve posts by user", async () => {
    if (!db) throw new Error("Database not connected");
    
    const posts = await db
      .select()
      .from(schema.posts)
      .where(eq(schema.posts.userId, testUserId));

    expect(posts.length).toBeGreaterThan(0);
    expect(posts[0].userId).toBe(testUserId);
  });

  it("should create a comment on a post", async () => {
    if (!db) throw new Error("Database not connected");
    
    // Get the first post
    const [post] = await db
      .select()
      .from(schema.posts)
      .where(eq(schema.posts.userId, testUserId))
      .limit(1);

    const commentResult = await db
      .insert(schema.comments)
      .values({
        postId: post.id,
        userId: testUserId,
        content: "素晴らしいアガベですね！",
      })
      .$returningId();

    const commentId = commentResult[0].id;
    
    // Fetch the created comment
    const [comment] = await db
      .select()
      .from(schema.comments)
      .where(eq(schema.comments.id, commentId));

    expect(comment).toBeDefined();
    expect(comment.postId).toBe(post.id);
    expect(comment.content).toBe("素晴らしいアガベですね！");

    // Clean up comment
    await db.delete(schema.comments).where(eq(schema.comments.id, commentId));
  });

  it("should create and remove a like", async () => {
    if (!db) throw new Error("Database not connected");
    
    // Get the first post
    const [post] = await db
      .select()
      .from(schema.posts)
      .where(eq(schema.posts.userId, testUserId))
      .limit(1);

    // Create a like
    const likeResult = await db
      .insert(schema.likes)
      .values({
        postId: post.id,
        userId: testUserId,
      })
      .$returningId();

    const likeId = likeResult[0].id;
    
    // Verify like was created
    const [like] = await db
      .select()
      .from(schema.likes)
      .where(eq(schema.likes.id, likeId));

    expect(like).toBeDefined();
    expect(like.postId).toBe(post.id);

    // Remove the like
    await db.delete(schema.likes).where(eq(schema.likes.id, likeId));

    // Verify it's removed
    const likes = await db
      .select()
      .from(schema.likes)
      .where(eq(schema.likes.postId, post.id));

    expect(likes.length).toBe(0);
  });
});
