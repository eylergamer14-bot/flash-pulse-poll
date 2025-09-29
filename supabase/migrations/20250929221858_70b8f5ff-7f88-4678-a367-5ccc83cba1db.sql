-- Function to insert test votes for choropleth visualization
CREATE OR REPLACE FUNCTION insert_test_votes_for_choropleth(
  p_poll_id UUID,
  p_votes_per_region INTEGER DEFAULT 80
) RETURNS JSONB AS $$
DECLARE
  v_options UUID[];
  v_option_id UUID;
  v_total_inserted INTEGER := 0;
  v_countries TEXT[] := ARRAY['BR', 'AR', 'MX', 'US', 'FR', 'DE', 'GB', 'IT', 'ES', 'PT', 'NL', 'SE', 'NO', 'DK', 'FI', 'BE', 'CH', 'AT', 'PL', 'CZ', 'JP', 'CN', 'IN', 'KR', 'ID', 'PH', 'TH', 'VN', 'MY', 'SG', 'AU', 'NZ', 'ZA', 'NG', 'EG', 'KE', 'CA', 'CL', 'PE', 'VE', 'EC'];
  v_us_states TEXT[] := ARRAY['CA', 'TX', 'FL', 'NY', 'IL', 'PA', 'OH', 'GA', 'NC', 'MI', 'NJ', 'VA', 'WA', 'AZ', 'MA'];
  v_country TEXT;
  v_state TEXT;
  v_i INTEGER;
  v_vote_distribution INTEGER[];
BEGIN
  -- Get all poll options
  SELECT array_agg(id) INTO v_options
  FROM public.poll_options
  WHERE poll_id = p_poll_id;

  IF v_options IS NULL OR array_length(v_options, 1) = 0 THEN
    RAISE EXCEPTION 'No options found for poll %', p_poll_id;
  END IF;

  -- Insert votes for countries
  FOREACH v_country IN ARRAY v_countries LOOP
    -- Vary the distribution: pick a winning option and distribute votes
    v_option_id := v_options[1 + (random() * (array_length(v_options, 1) - 1))::INTEGER];
    
    FOR v_i IN 1..p_votes_per_region LOOP
      -- 60% votes go to the "winning" option, 40% distributed among others
      IF random() < 0.6 THEN
        v_option_id := v_options[1 + (random() * (array_length(v_options, 1) - 1))::INTEGER];
      END IF;
      
      INSERT INTO public.votes (poll_id, option_id, country_code, device_id)
      VALUES (
        p_poll_id,
        v_option_id,
        v_country,
        'test_device_' || v_country || '_' || v_i
      );
      
      v_total_inserted := v_total_inserted + 1;
    END LOOP;
  END LOOP;

  -- Insert votes for US states
  FOREACH v_state IN ARRAY v_us_states LOOP
    v_option_id := v_options[1 + (random() * (array_length(v_options, 1) - 1))::INTEGER];
    
    FOR v_i IN 1..p_votes_per_region LOOP
      IF random() < 0.6 THEN
        v_option_id := v_options[1 + (random() * (array_length(v_options, 1) - 1))::INTEGER];
      END IF;
      
      INSERT INTO public.votes (poll_id, option_id, country_code, state_code, device_id)
      VALUES (
        p_poll_id,
        v_option_id,
        'US',
        v_state,
        'test_device_US_' || v_state || '_' || v_i
      );
      
      v_total_inserted := v_total_inserted + 1;
    END LOOP;
  END LOOP;

  -- Update poll counts
  UPDATE public.polls
  SET votes_count = votes_count + v_total_inserted,
      updated_at = now()
  WHERE id = p_poll_id;

  -- Update option counts
  UPDATE public.poll_options po
  SET votes_count = (
    SELECT COUNT(*) 
    FROM public.votes v 
    WHERE v.option_id = po.id AND v.poll_id = p_poll_id
  )
  WHERE po.poll_id = p_poll_id;

  RETURN jsonb_build_object(
    'success', true,
    'total_votes_inserted', v_total_inserted,
    'countries_covered', array_length(v_countries, 1),
    'us_states_covered', array_length(v_us_states, 1),
    'poll_id', p_poll_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;