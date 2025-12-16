import { getDb } from "../server/db";
import * as schema from "../drizzle/schema";

async function seedDemoData() {
  const db = await getDb();
  if (!db) {
    console.error("Database connection failed");
    process.exit(1);
  }

  try {
    console.log("Seeding demo data...");

    // Create demo user
    const [demoUser] = await db
      .insert(schema.users)
      .values({
        openId: "demo-user",
        name: "デモユーザー",
        email: "demo@agave.local",
        loginMethod: "demo",
        lastSignedIn: new Date(),
      })
      .$returningId();

    console.log("✓ Demo user created:", demoUser.id);

    // Create other demo users
    const [user2] = await db
      .insert(schema.users)
      .values({
        openId: "agave-lover-1",
        name: "アガベ愛好家A",
        email: "lover1@agave.local",
        loginMethod: "demo",
        lastSignedIn: new Date(),
      })
      .$returningId();

    const [user3] = await db
      .insert(schema.users)
      .values({
        openId: "agave-lover-2",
        name: "アガベ愛好家B",
        email: "lover2@agave.local",
        loginMethod: "demo",
        lastSignedIn: new Date(),
      })
      .$returningId();

    console.log("✓ Other demo users created");

    // Create demo posts
    const posts = [
      {
        userId: user2.id,
        imageUrl: "https://via.placeholder.com/400x300?text=Agave+Titanota",
        variety: "チタノタ",
        description: "美しいチタノタです。育成中です。",
      },
      {
        userId: user3.id,
        imageUrl: "https://via.placeholder.com/400x300?text=Agave+Oteroi",
        variety: "オテロイ",
        description: "オテロイの大株です。",
      },
      {
        userId: demoUser.id,
        imageUrl: "https://via.placeholder.com/400x300?text=Agave+Holida",
        variety: "ホリダ",
        description: "ホリダの子株をゲットしました！",
      },
    ];

    for (const post of posts) {
      await db.insert(schema.posts).values(post);
    }

    console.log("✓ Demo posts created");

    // Create demo comments
    const postList = await db.select().from(schema.posts).limit(3);
    for (let i = 0; i < postList.length; i++) {
      await db.insert(schema.comments).values({
        postId: postList[i].id,
        userId: i === 0 ? demoUser.id : user2.id,
        content: "素晴らしいアガベですね！",
      });
    }

    console.log("✓ Demo comments created");

    // Create demo likes
    for (const post of postList) {
      await db.insert(schema.likes).values({
        postId: post.id,
        userId: demoUser.id,
      });
    }

    console.log("✓ Demo likes created");

    console.log("\n✅ Demo data seeding completed!");
    process.exit(0);
  } catch (error) {
    console.error("Error seeding demo data:", error);
    process.exit(1);
  }
}

seedDemoData();
