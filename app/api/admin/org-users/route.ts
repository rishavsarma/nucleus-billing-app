import { randomBytes } from "crypto"
import { NextResponse } from "next/server"
import { badRequest, dbError, readJson } from "@/lib/api-response"
import { createAdminClient } from "@/lib/supabase/admin"
import { requireSuperadmin } from "@/lib/database/require-org"

// Superadmin-only bootstrap path for a brand-new organization's first user:
// billing.memberships.user_id is a hard FK into auth.users, so linking a
// membership to someone who doesn't have an account yet requires actually
// creating that account first — there's no other way to get a usable
// user_id. This creates the auth user with a generated temporary password
// (returned once, never stored) and the org membership in one request.
function generateTemporaryPassword(): string {
  return randomBytes(12).toString("base64url")
}

export async function POST(request: Request) {
  const auth = await requireSuperadmin()
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: 403 })
  }

  const body = await readJson(request)
  if (!body)
    return badRequest("invalid_json", "Request body must be valid JSON.")
  const { orgId, email, role } = body as {
    orgId?: string
    email?: string
    role?: string
  }
  if (!orgId || !email || !role) {
    return NextResponse.json(
      { error: '"orgId", "email" and "role" are required' },
      { status: 400 }
    )
  }
  if (!["owner", "admin", "member"].includes(role)) {
    return NextResponse.json({ error: 'Invalid "role"' }, { status: 400 })
  }

  const admin = createAdminClient()
  const temporaryPassword = generateTemporaryPassword()

  const { data: created, error: createError } =
    await admin.auth.admin.createUser({
      email,
      password: temporaryPassword,
      email_confirm: true,
    })
  if (createError || !created.user) {
    // Log the real reason server-side; return a stable code, not GoTrue's
    // raw text. The one case the UI needs to tell apart is a duplicate email.
    console.error("[auth] admin-org-users:POST createUser:", createError)
    const exists =
      createError?.code === "email_exists" ||
      createError?.code === "user_already_exists"
    return NextResponse.json(
      exists
        ? { error: "A user with this email already exists.", code: "email_exists" }
        : { error: "Could not create the user.", code: "create_user_failed" },
      { status: exists ? 409 : 400 }
    )
  }

  const { error: membershipError } = await admin
    .schema("billing")
    .from("memberships")
    .insert({ org_id: orgId, user_id: created.user.id, role })

  if (membershipError) {
    // Roll back the auth user so a failed membership insert doesn't leave an
    // orphaned account with no org access and no way to reach it again.
    await admin.auth.admin.deleteUser(created.user.id)
    return dbError(membershipError, "admin-org-users:POST")
  }

  return NextResponse.json(
    { userId: created.user.id, email, temporaryPassword },
    { status: 201 }
  )
}
