-- Insertar 8 países principales con geometrías rectangulares simplificadas
INSERT INTO public.world_countries (iso_a2, name, geometry, centroid) VALUES
  -- América
  ('US', 'United States', '{"type":"Polygon","coordinates":[[[-125,25],[-125,49],[-66,49],[-66,25],[-125,25]]]}', '{"type":"Point","coordinates":[-95.7129,37.0902]}'),
  ('MX', 'Mexico', '{"type":"Polygon","coordinates":[[[-117,14],[-117,32],[-86,32],[-86,14],[-117,14]]]}', '{"type":"Point","coordinates":[-102.5528,23.6345]}'),
  ('BR', 'Brazil', '{"type":"Polygon","coordinates":[[[-73,-33],[-73,5],[-34,5],[-34,-33],[-73,-33]]]}', '{"type":"Point","coordinates":[-51.9253,-14.2350]}'),
  ('CO', 'Colombia', '{"type":"Polygon","coordinates":[[[-79,-4],[-79,12],[-66,12],[-66,-4],[-79,-4]]]}', '{"type":"Point","coordinates":[-74.2973,4.5709]}'),
  
  -- Europa
  ('ES', 'Spain', '{"type":"Polygon","coordinates":[[[-9,36],[-9,43],[4,43],[4,36],[-9,36]]]}', '{"type":"Point","coordinates":[-3.7492,40.4637]}'),
  ('FR', 'France', '{"type":"Polygon","coordinates":[[[-5,42],[-5,51],[8,51],[8,42],[-5,42]]]}', '{"type":"Point","coordinates":[2.2137,46.2276]}'),
  ('DE', 'Germany', '{"type":"Polygon","coordinates":[[[5,47],[5,55],[15,55],[15,47],[5,47]]]}', '{"type":"Point","coordinates":[10.4515,51.1657]}'),
  ('GB', 'United Kingdom', '{"type":"Polygon","coordinates":[[[-8,50],[-8,59],[2,59],[2,50],[-8,50]]]}', '{"type":"Point","coordinates":[-3.4360,55.3781]}');

-- Insertar 8 estados USA con geometrías rectangulares simplificadas
INSERT INTO public.us_states (state_abbr, name, fips, geometry, centroid) VALUES
  ('CA', 'California', '06', '{"type":"Polygon","coordinates":[[[-124,32],[-124,42],[-114,42],[-114,32],[-124,32]]]}', '{"type":"Point","coordinates":[-119.4179,36.7783]}'),
  ('TX', 'Texas', '48', '{"type":"Polygon","coordinates":[[[-106,25],[-106,36],[-93,36],[-93,25],[-106,25]]]}', '{"type":"Point","coordinates":[-99.9018,31.9686]}'),
  ('NY', 'New York', '36', '{"type":"Polygon","coordinates":[[[-79,40],[-79,45],[-71,45],[-71,40],[-79,40]]]}', '{"type":"Point","coordinates":[-74.2179,43.2994]}'),
  ('FL', 'Florida', '12', '{"type":"Polygon","coordinates":[[[-87,24],[-87,31],[-80,31],[-80,24],[-87,24]]]}', '{"type":"Point","coordinates":[-81.5158,27.6648]}'),
  ('IL', 'Illinois', '17', '{"type":"Polygon","coordinates":[[[-91,36],[-91,42],[-87,42],[-87,36],[-91,36]]]}', '{"type":"Point","coordinates":[-89.3985,40.6331]}'),
  ('PA', 'Pennsylvania', '42', '{"type":"Polygon","coordinates":[[[-80,39],[-80,42],[-74,42],[-74,39],[-80,39]]]}', '{"type":"Point","coordinates":[-77.1945,41.2033]}'),
  ('OH', 'Ohio', '39', '{"type":"Polygon","coordinates":[[[-84,38],[-84,42],[-80,42],[-80,38],[-84,38]]]}', '{"type":"Point","coordinates":[-82.9071,40.4173]}'),
  ('GA', 'Georgia', '13', '{"type":"Polygon","coordinates":[[[-85,30],[-85,35],[-80,35],[-80,30],[-85,30]]]}', '{"type":"Point","coordinates":[-83.5007,32.1656]}');