import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/db/server'
import { validateAdminAuth, adminAuthError } from '@/lib/middleware/admin-auth'

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // SECURITY: the previous inline check ignored expires_at, so an admin whose grant
    // had lapsed could still edit admin roles.
    const authResult = await validateAdminAuth(request)
    if (!authResult.success || !authResult.context) {
      return adminAuthError(authResult)
    }

    const { id } = await params
    const requesterRole = { role_key: authResult.context.role }
    const serviceClient = getServiceClient()

    // Get target admin role
    const { data: targetRole } = await serviceClient
      .from('user_admin_role')
      .select('role_key, user_id')
      .eq('id', id)
      .single()

    if (!targetRole) {
      return NextResponse.json({ success: false, error: 'Admin role not found' }, { status: 404 })
    }

    // Cannot edit super_admin unless you are super_admin
    if (targetRole.role_key === 'super_admin' && requesterRole.role_key !== 'super_admin') {
      return NextResponse.json({ success: false, error: 'Cannot modify super admin' }, { status: 403 })
    }

    const body = await request.json()
    const { role_key, expires_at } = body

    // Only super_admin can promote to super_admin
    if (role_key === 'super_admin' && requesterRole.role_key !== 'super_admin') {
      return NextResponse.json({ success: false, error: 'Only super admins can create super admins' }, { status: 403 })
    }

    const { data: updated, error } = await serviceClient
      .from('user_admin_role')
      .update({
        role_key: role_key || targetRole.role_key,
        expires_at: expires_at,
      })
      .eq('id', id)
      .select()
      .single()

    if (error) throw error

    await serviceClient.from('audit_log').insert({
      actor_id: authResult.context.userId,
      actor_type: 'admin',
      action: 'admin_role_updated',
      target_type: 'user_admin_role',
      target_id: id,
      metadata: {
        target_user_id: targetRole.user_id,
        previous_role_key: targetRole.role_key,
        new_role_key: role_key || targetRole.role_key,
        expires_at: expires_at ?? null,
        updated_by_role: authResult.context.role,
      },
    })

    return NextResponse.json({ success: true, data: updated })
  } catch (error) {
    console.error('Error updating admin:', error)
    return NextResponse.json({ success: false, error: 'Failed to update admin' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // SECURITY: revoking an admin role previously ran behind an inline check that
    // ignored expires_at.
    const authResult = await validateAdminAuth(request)
    if (!authResult.success || !authResult.context) {
      return adminAuthError(authResult)
    }

    const { id } = await params
    const serviceClient = getServiceClient()

    // Get target admin role
    const { data: targetRole } = await serviceClient
      .from('user_admin_role')
      .select('role_key, user_id')
      .eq('id', id)
      .single()

    if (!targetRole) {
      return NextResponse.json({ success: false, error: 'Admin role not found' }, { status: 404 })
    }

    // Cannot delete super_admin
    if (targetRole.role_key === 'super_admin') {
      return NextResponse.json({ success: false, error: 'Cannot remove super admin' }, { status: 403 })
    }

    // Cannot delete yourself
    if (targetRole.user_id === authResult.context.userId) {
      return NextResponse.json({ success: false, error: 'Cannot remove yourself' }, { status: 400 })
    }

    const { error } = await serviceClient
      .from('user_admin_role')
      .delete()
      .eq('id', id)

    if (error) throw error

    await serviceClient.from('audit_log').insert({
      actor_id: authResult.context.userId,
      actor_type: 'admin',
      action: 'admin_role_revoked',
      target_type: 'user_admin_role',
      target_id: id,
      metadata: {
        target_user_id: targetRole.user_id,
        revoked_role_key: targetRole.role_key,
        revoked_by_role: authResult.context.role,
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error removing admin:', error)
    return NextResponse.json({ success: false, error: 'Failed to remove admin' }, { status: 500 })
  }
}
