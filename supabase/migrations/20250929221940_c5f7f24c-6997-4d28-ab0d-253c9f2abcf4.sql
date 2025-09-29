-- Function to get detailed results for a specific region (country or US state)
CREATE OR REPLACE FUNCTION fn_poll_region_details(
  p_poll_id UUID,
  p_region_code TEXT,
  p_is_us_state BOOLEAN DEFAULT false
) RETURNS JSONB AS $$
DECLARE
  v_result JSONB;
  v_region_name TEXT;
  v_total_votes INTEGER;
BEGIN
  -- Get region name
  IF p_is_us_state THEN
    SELECT name INTO v_region_name
    FROM public.us_states
    WHERE state_abbr = p_region_code;
  ELSE
    SELECT name INTO v_region_name
    FROM public.world_countries
    WHERE iso_a2 = p_region_code;
  END IF;

  -- Count total votes in region
  SELECT COUNT(*) INTO v_total_votes
  FROM public.votes
  WHERE poll_id = p_poll_id
    AND (
      (p_is_us_state AND state_code = p_region_code) OR
      (NOT p_is_us_state AND country_code = p_region_code)
    );

  -- Build detailed results
  SELECT jsonb_build_object(
    'region_code', p_region_code,
    'region_name', COALESCE(v_region_name, p_region_code),
    'is_us_state', p_is_us_state,
    'total_votes', v_total_votes,
    'options', COALESCE(
      (
        SELECT jsonb_agg(
          jsonb_build_object(
            'option_id', po.id,
            'option_text', po.text,
            'option_image', po.image_url,
            'votes', COALESCE(vote_counts.count, 0),
            'percentage', CASE 
              WHEN v_total_votes > 0 THEN ROUND((COALESCE(vote_counts.count, 0)::NUMERIC / v_total_votes::NUMERIC) * 100, 2)
              ELSE 0
            END
          )
          ORDER BY COALESCE(vote_counts.count, 0) DESC
        )
        FROM public.poll_options po
        LEFT JOIN (
          SELECT option_id, COUNT(*) as count
          FROM public.votes
          WHERE poll_id = p_poll_id
            AND (
              (p_is_us_state AND state_code = p_region_code) OR
              (NOT p_is_us_state AND country_code = p_region_code)
            )
          GROUP BY option_id
        ) vote_counts ON vote_counts.option_id = po.id
        WHERE po.poll_id = p_poll_id
      ),
      '[]'::jsonb
    )
  ) INTO v_result;

  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;