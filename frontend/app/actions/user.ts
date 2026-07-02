"use server";

import { auth, clerkClient } from "@clerk/nextjs/server";

export async function deleteUserAccount() {
  const { userId } = await auth();
  
  if (!userId) {
    throw new Error("Unauthorized");
  }

  try {
    const client = await clerkClient();
    await client.users.deleteUser(userId);
  } catch (error) {
    console.error("Failed to delete user via clerkClient:", error);
    throw new Error("Failed to delete user");
  }
}
