/**
 * Membership: who can sign in to the portal (and so to every co-op service).
 * People become members when an admin adds them or approves their request to join.
 */
import { and, asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { joinRequest, user } from "@/db/schema";
import { config } from "@/lib/config";
import { normalizeEmail, sendEmail } from "@/server/email";

export type Role = "member" | "admin";

export const memberInput = z.object({
  name: z.string().trim().min(1, "Enter their name.").max(80, "Use 80 characters or fewer."),
  email: z.string().transform(normalizeEmail).pipe(z.email("Enter an email address like name@example.com.")),
});

export const joinRequestInput = memberInput.extend({
  note: z.string().trim().max(1000, "Use 1,000 characters or fewer.").default(""),
});

export class MemberError extends Error {}

export async function findUserByEmail(email: string) {
  const [row] = await db.select().from(user).where(eq(user.email, normalizeEmail(email)));
  return row ?? null;
}

/** Adds a member and emails them how to sign in. */
export async function addMember(input: z.input<typeof memberInput>, role: Role = "member") {
  const { name, email } = memberInput.parse(input);
  if (await findUserByEmail(email)) throw new MemberError("That email address already belongs to a member.");
  const [created] = await db
    .insert(user)
    .values({ id: crypto.randomUUID(), name, email, emailVerified: false, role })
    .returning();
  await sendEmail({
    to: email,
    template: "member.invited",
    subject: `You're a member of ${config.coopName}`,
    text: [
      `Hi ${name},`,
      `You've been added as a member of ${config.coopName}. Sign in with this email address to see the co-op's services:`,
      `${config.portalUrl}/sign-in`,
      "There's no password: we'll email you a sign-in link each time.",
    ].join("\n\n"),
  });
  return created!;
}

export async function listMembers() {
  return db.select().from(user).orderBy(asc(user.name));
}

// ---------- Requests to join ----------

/**
 * Records a request from the splash page. Always looks the same to the person
 * asking, whether or not the address is already a member or already asked.
 */
export async function requestToJoin(input: z.input<typeof joinRequestInput>) {
  const data = joinRequestInput.parse(input);
  if (await findUserByEmail(data.email)) return;
  const [pending] = await db
    .select({ id: joinRequest.id })
    .from(joinRequest)
    .where(and(eq(joinRequest.email, data.email), eq(joinRequest.status, "pending")));
  if (pending) return;
  await db.insert(joinRequest).values(data);
}

export async function listPendingRequests() {
  return db.select().from(joinRequest).where(eq(joinRequest.status, "pending")).orderBy(desc(joinRequest.createdAt));
}

export async function decideRequest(requestId: string, decision: "approved" | "declined", adminId: string) {
  return db.transaction(async (tx) => {
    const [request] = await tx.select().from(joinRequest).where(eq(joinRequest.id, requestId)).for("update");
    if (!request || request.status !== "pending") throw new MemberError("That request has already been handled.");
    await tx
      .update(joinRequest)
      .set({ status: decision, decidedBy: adminId, decidedAt: new Date() })
      .where(eq(joinRequest.id, requestId));
    return request;
  }).then(async (request) => {
    if (decision === "approved" && !(await findUserByEmail(request.email))) {
      await addMember({ name: request.name, email: request.email });
    }
    return request;
  });
}
