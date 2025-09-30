import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    console.log('🧹 Starting cache cleanup...');

    // Delete expired cache entries
    const { data: expiredData, error: expiredError } = await supabaseAdmin
      .from('rayo_ai_cache')
      .delete()
      .lt('expires_at', new Date().toISOString())
      .select('id');

    if (expiredError) {
      console.error('Error deleting expired cache:', expiredError);
      throw expiredError;
    }

    const expiredCount = expiredData?.length || 0;
    console.log(`✅ Deleted ${expiredCount} expired cache entries`);

    // Delete unused cache entries (not accessed in 60 days and hit_count = 0)
    const sixtyDaysAgo = new Date();
    sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

    const { data: unusedData, error: unusedError } = await supabaseAdmin
      .from('rayo_ai_cache')
      .delete()
      .lt('last_used_at', sixtyDaysAgo.toISOString())
      .eq('hit_count', 0)
      .select('id');

    if (unusedError) {
      console.error('Error deleting unused cache:', unusedError);
      throw unusedError;
    }

    const unusedCount = unusedData?.length || 0;
    console.log(`✅ Deleted ${unusedCount} unused cache entries`);

    // Get cache statistics
    const { count: totalCache } = await supabaseAdmin
      .from('rayo_ai_cache')
      .select('*', { count: 'exact', head: true });

    const { data: statsData } = await supabaseAdmin
      .from('rayo_ai_cache')
      .select('tokens_saved, hit_count');

    const totalTokensSaved = statsData?.reduce((sum, row) => sum + (row.tokens_saved * row.hit_count), 0) || 0;
    const totalHits = statsData?.reduce((sum, row) => sum + row.hit_count, 0) || 0;

    const result = {
      success: true,
      cleanup: {
        expired_deleted: expiredCount,
        unused_deleted: unusedCount,
        total_deleted: expiredCount + unusedCount
      },
      stats: {
        total_cache_entries: totalCache || 0,
        total_tokens_saved: totalTokensSaved,
        total_cache_hits: totalHits,
        estimated_cost_saved: (totalTokensSaved / 1_000_000 * 0.075).toFixed(2) // Gemini Flash pricing
      },
      timestamp: new Date().toISOString()
    };

    console.log('📊 Cleanup summary:', result);

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in cleanup-cache function:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error'
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
