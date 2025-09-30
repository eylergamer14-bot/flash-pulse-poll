-- ==========================================
-- Recrear vistas con security_invoker = true
-- Esto hace que las vistas respeten RLS
-- ==========================================

-- Eliminar las vistas existentes
DROP VIEW IF EXISTS v_votes_aggregated CASCADE;
DROP VIEW IF EXISTS v_poll_results_by_country CASCADE;
DROP VIEW IF EXISTS v_poll_winner_by_country CASCADE;
DROP VIEW IF EXISTS v_poll_winner_by_us_state CASCADE;

-- Recrear v_votes_aggregated con security_invoker
CREATE VIEW v_votes_aggregated
WITH (security_invoker = true) AS
SELECT 
  v.poll_id,
  v.option_id,
  DATE(v.created_at) as vote_date,
  v.country_code,
  v.country,
  v.state_code,
  v.city as city_aggregated,
  COUNT(*) as votes_by_country
FROM votes v
GROUP BY 
  v.poll_id, 
  v.option_id, 
  DATE(v.created_at),
  v.country_code,
  v.country,
  v.state_code,
  v.city;

-- Recrear v_poll_results_by_country con security_invoker
CREATE VIEW v_poll_results_by_country
WITH (security_invoker = true) AS
SELECT 
  v.poll_id,
  v.option_id,
  po.text as option_text,
  v.country_code,
  COUNT(*) as votes
FROM votes v
JOIN poll_options po ON po.id = v.option_id
WHERE v.country_code IS NOT NULL
GROUP BY v.poll_id, v.option_id, po.text, v.country_code;

-- Recrear v_poll_winner_by_country con security_invoker
CREATE VIEW v_poll_winner_by_country
WITH (security_invoker = true) AS
WITH country_votes AS (
  SELECT 
    v.poll_id,
    v.country_code,
    v.option_id,
    po.text as option_text,
    COUNT(*) as votes
  FROM votes v
  JOIN poll_options po ON po.id = v.option_id
  WHERE v.country_code IS NOT NULL
  GROUP BY v.poll_id, v.country_code, v.option_id, po.text
),
country_totals AS (
  SELECT 
    poll_id,
    country_code,
    SUM(votes) as total_votes
  FROM country_votes
  GROUP BY poll_id, country_code
),
ranked_options AS (
  SELECT 
    cv.*,
    ct.total_votes,
    ROW_NUMBER() OVER (PARTITION BY cv.poll_id, cv.country_code ORDER BY cv.votes DESC) as rank
  FROM country_votes cv
  JOIN country_totals ct ON cv.poll_id = ct.poll_id AND cv.country_code = ct.country_code
)
SELECT 
  poll_id,
  country_code,
  option_id as winner_option_id,
  option_text as winner_option_text,
  votes as winner_votes,
  total_votes,
  ROUND((votes::numeric / total_votes::numeric) * 100, 2) as winner_pct
FROM ranked_options
WHERE rank = 1;

-- Recrear v_poll_winner_by_us_state con security_invoker
CREATE VIEW v_poll_winner_by_us_state
WITH (security_invoker = true) AS
WITH state_votes AS (
  SELECT 
    v.poll_id,
    v.state_code,
    v.option_id,
    po.text as option_text,
    COUNT(*) as votes
  FROM votes v
  JOIN poll_options po ON po.id = v.option_id
  WHERE v.country_code = 'US' AND v.state_code IS NOT NULL
  GROUP BY v.poll_id, v.state_code, v.option_id, po.text
),
state_totals AS (
  SELECT 
    poll_id,
    state_code,
    SUM(votes) as total_votes
  FROM state_votes
  GROUP BY poll_id, state_code
),
ranked_options AS (
  SELECT 
    sv.*,
    st.total_votes,
    ROW_NUMBER() OVER (PARTITION BY sv.poll_id, sv.state_code ORDER BY sv.votes DESC) as rank
  FROM state_votes sv
  JOIN state_totals st ON sv.poll_id = st.poll_id AND sv.state_code = st.state_code
)
SELECT 
  poll_id,
  state_code,
  option_id as winner_option_id,
  option_text as winner_option_text,
  votes as winner_votes,
  total_votes,
  ROUND((votes::numeric / total_votes::numeric) * 100, 2) as winner_pct
FROM ranked_options
WHERE rank = 1;

-- Otorgar permisos explícitos a las vistas
GRANT SELECT ON v_votes_aggregated TO anon, authenticated;
GRANT SELECT ON v_poll_results_by_country TO anon, authenticated;
GRANT SELECT ON v_poll_winner_by_country TO anon, authenticated;
GRANT SELECT ON v_poll_winner_by_us_state TO anon, authenticated;