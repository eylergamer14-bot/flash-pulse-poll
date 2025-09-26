import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    )

    // Get the authorization header
    const authHeader = req.headers.get('Authorization')!
    const token = authHeader.replace('Bearer ', '')

    // Verify the JWT token and get user
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser(token)
    
    if (userError || !user) {
      console.error('Auth error:', userError)
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Check if current user is admin
    const { data: isCurrentUserAdmin, error: adminCheckError } = await supabaseClient
      .rpc('is_user_admin', { user_uuid: user.id })

    if (adminCheckError || !isCurrentUserAdmin) {
      console.error('Admin check error:', adminCheckError)
      return new Response(
        JSON.stringify({ error: 'Forbidden: Admin access required' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { action, target_user_id } = await req.json()

    let result
    let message

    switch (action) {
      case 'promote_to_admin':
        const { error: promoteError } = await supabaseClient
          .rpc('promote_user_to_admin_by_admin', { target_user_id })
        
        if (promoteError) {
          throw promoteError
        }
        
        result = { success: true }
        message = 'User promoted to admin successfully'
        break

      case 'verify_user':
        const { error: verifyError } = await supabaseClient
          .rpc('verify_user', { target_user_id })
        
        if (verifyError) {
          throw verifyError
        }
        
        result = { success: true }
        message = 'User verified successfully'
        break

      case 'get_system_health':
        const { data: healthData, error: healthError } = await supabaseClient
          .rpc('get_system_health_admin')
        
        if (healthError) {
          throw healthError
        }
        
        result = healthData
        message = 'System health retrieved successfully'
        break

      default:
        return new Response(
          JSON.stringify({ error: 'Invalid action' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
    }

    console.log(`Admin action ${action} completed by user ${user.id}`)

    return new Response(
      JSON.stringify({ 
        success: true, 
        message,
        data: result 
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Admin action error:', error)
    
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})