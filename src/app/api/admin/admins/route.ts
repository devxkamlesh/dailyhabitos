import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/db/server'
import { validateAdminAuth, adminAuthError } from '@/lib/middleware/admin-auth'

export async function GET(request: NextRequest) {
  try {
    // SECURITY: was a hand-rolled role lookup that ignored expires_at, so an admin
    // whose grant had lapsed could still read the admin roster. validateAdminAuth
    // checks expiry, the IP allowlist and 2FA, and writes the access to audit_log.
    const authResult = await validateAdminAuth(request)
    if (!authResult.success || !authResult.context) {
      return adminAuthError(authResult)
    }

    const serviceClient = getServiceClient()

    // Get all admins with user info
    const { data: admins, error } = await serviceClient
      .from('user_admin_role')
      .select(`
        id,
        user_id,
        role_key,
        granted_by,
        granted_at,
        expires_at
      `)
      .order('granted_at', { ascending: false })

    if (error) throw error

    // Get user details for each admin
    const adminIds = admins?.map((a: { user_id: string }) => a.user_id) || []
    const { data: users } = await serviceClient
      .from('user')
      .select('id, email')
      .in('id', adminIds)

    // Get profiles separately
    const { data: profiles } = await serviceClient
      .from('user_profile')
      .select('user_id, display_name')
      .in('user_id', adminIds)

    const userMap = new Map((users || []).map((u: { id: string; email: string }) => [u.id, u]))
    const profileMap = new Map((profiles || []).map((p: { user_id: string; display_name: string | null }) => [p.user_id, p]))
    
    const enrichedAdmins = admins?.map((admin: { user_id: string; id: string; role_key: string; granted_by: string | null; granted_at: string; expires_at: string | null }) => {
      const userData = userMap.get(admin.user_id) as { id: string; email: string } | undefined
      const profileData = profileMap.get(admin.user_id) as { display_name: string | null } | undefined
      return {
        ...admin,
        user_email: userData?.email || 'Unknown',
        user_name: profileData?.display_name || null,
      }
    }) || []

    return NextResponse.json({ success: true, data: enrichedAdmins })
  } catch (error) {
    console.error('Error fetching admins:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch admins' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    // SECURITY: granting an admin role is the highest-privilege write in the app, and
    // the previous inline check ignored expires_at — a lapsed admin could still grant
    // roles, including re-granting their own.
    const authResult = await validateAdminAuth(request)
    if (!authResult.success || !authResult.context) {
      return adminAuthError(authResult)
    }

    const requesterRole = { role_key: authResult.context.role }
    const serviceClient = getServiceClient()

    const body = await request.json()
    const { user_email, role_key, expires_at } = body

    if (!user_email || !role_key) {
      return NextResponse.json({ success: false, error: 'Email and role are required' }, { status: 400 })
    }

    // Only super_admin can create other super_admins
    if (role_key === 'super_admin' && requesterRole.role_key !== 'super_admin') {
      return NextResponse.json({ success: false, error: 'Only super admins can create super admins' }, { status: 403 })
    }

    // Find user by email
    const { data: targetUser } = await serviceClient
      .from('user')
      .select('id')
      .eq('email', user_email)
      .single()

    if (!targetUser) {
      return NextResponse.json({ success: false, error: 'User not found with that email' }, { status: 404 })
    }

    // Check if already admin
    const { data: existingRole } = await serviceClient
      .from('user_admin_role')
      .select('id')
      .eq('user_id', targetUser.id)
      .single()

    if (existingRole) {
      return NextResponse.json({ success: false, error: 'User is already an admin' }, { status: 400 })
    }

    // Create admin role
    const { data: newRole, error } = await serviceClient
      .from('user_admin_role')
      .insert({
        user_id: targetUser.id,
        role_key,
        granted_by: authResult.context.userId,
        expires_at: expires_at || null,
      })
      .select()
      .single()

    if (error) throw error

    // Granting admin is destructive in the sense that matters: it changes who can
    // reach every other admin endpoint. It has to leave a trail.
    await serviceClient.from('audit_log').insert({
      actor_id: authResult.context.userId,
      actor_type: 'admin',
      action: 'admin_role_granted',
      target_type: 'user_admin_role',
      target_id: newRole.id,
      metadata: {
        target_user_id: targetUser.id,
        target_user_email: user_email,
        role_key,
        expires_at: expires_at || null,
        granted_by_role: authResult.context.role,
      },
    })

    return NextResponse.json({ success: true, data: newRole })
  } catch (error) {
    console.error('Error adding admin:', error)
    return NextResponse.json({ success: false, error: 'Failed to add admin' }, { status: 500 })
  }
}
