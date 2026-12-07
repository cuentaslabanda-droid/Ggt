-- Datos iniciales de ejemplo (precios de ejemplo en USD).
-- Se cargan con `supabase db reset` en local o pegándolos en el editor SQL del proyecto.

insert into public.continents (code, name, center_lon, center_lat, zoom) values
  ('NA', 'Norteamérica', -100, 42, 1.7),
  ('SA', 'Sudamérica', -60, -18, 2.1),
  ('EU', 'Europa', 12, 50, 3.4),
  ('AF', 'África', 20, 3, 2.1),
  ('AS', 'Asia', 95, 32, 1.7),
  ('OC', 'Oceanía', 145, -27, 2.7)
on conflict (code) do nothing;

insert into public.cities (id, continent_code, name, country, lon, lat, iata, flight_from, hotel_min, hotel_max, tag, has_detail) values
  ('nyc', 'NA', 'Nueva York', 'Estados Unidos', -74, 40.71, 'JFK', 320, 140, 520, 'Ciudad', false),
  ('cun', 'NA', 'Cancún', 'México', -86.85, 21.16, 'CUN', 150, 90, 450, 'Playa', false),
  ('van', 'NA', 'Vancouver', 'Canadá', -123.12, 49.28, 'YVR', 380, 120, 400, 'Naturaleza', false),
  ('hav', 'NA', 'La Habana', 'Cuba', -82.37, 23.11, 'HAV', 260, 60, 220, 'Cultura', false),
  ('bue', 'SA', 'Buenos Aires', 'Argentina', -58.38, -34.6, 'EZE', 690, 50, 260, 'Ciudad', false),
  ('cus', 'SA', 'Cusco', 'Perú', -71.97, -13.53, 'CUZ', 540, 40, 220, 'Historia', false),
  ('rio', 'SA', 'Río de Janeiro', 'Brasil', -43.2, -22.9, 'GIG', 720, 60, 300, 'Playa', false),
  ('ctg', 'SA', 'Cartagena', 'Colombia', -75.48, 10.39, 'CTG', 410, 55, 280, 'Cultura', false),
  ('lis', 'EU', 'Lisboa', 'Portugal', -9.14, 38.72, 'LIS', 780, 70, 380, 'Barrios y lugares', true),
  ('par', 'EU', 'París', 'Francia', 2.35, 48.86, 'CDG', 820, 120, 600, 'Ciudad', false),
  ('rom', 'EU', 'Roma', 'Italia', 12.5, 41.9, 'FCO', 840, 95, 480, 'Historia', false),
  ('bcn', 'EU', 'Barcelona', 'España', 2.17, 41.39, 'BCN', 790, 90, 420, 'Playa y ciudad', false),
  ('rak', 'AF', 'Marrakech', 'Marruecos', -7.99, 31.63, 'RAK', 980, 45, 350, 'Cultura', false),
  ('cpt', 'AF', 'Ciudad del Cabo', 'Sudáfrica', 18.42, -33.92, 'CPT', 1240, 70, 400, 'Naturaleza', false),
  ('znz', 'AF', 'Zanzíbar', 'Tanzania', 39.19, -6.16, 'ZNZ', 1350, 60, 500, 'Playa', false),
  ('cai', 'AF', 'El Cairo', 'Egipto', 31.24, 30.04, 'CAI', 1020, 40, 300, 'Historia', false),
  ('tyo', 'AS', 'Tokio', 'Japón', 139.69, 35.68, 'HND', 1050, 80, 500, 'Ciudad', false),
  ('bkk', 'AS', 'Bangkok', 'Tailandia', 100.5, 13.76, 'BKK', 1120, 30, 260, 'Comida', false),
  ('bal', 'AS', 'Bali', 'Indonesia', 115.09, -8.34, 'DPS', 1290, 35, 450, 'Playa', false),
  ('sel', 'AS', 'Seúl', 'Corea del Sur', 126.98, 37.57, 'ICN', 1080, 70, 380, 'Ciudad', false),
  ('syd', 'OC', 'Sídney', 'Australia', 151.21, -33.87, 'SYD', 1380, 110, 450, 'Ciudad', false),
  ('zqn', 'OC', 'Queenstown', 'Nueva Zelanda', 168.66, -45.03, 'ZQN', 1520, 120, 520, 'Aventura', false),
  ('mel', 'OC', 'Melbourne', 'Australia', 144.96, -37.81, 'MEL', 1420, 100, 400, 'Café y arte', false)
on conflict (id) do nothing;

insert into public.barrios (id, city_id, name, vibe, hotel_from, shape, bbox, label_x, label_y) values
  ('belem', 'lis', 'Belém', 'Monumentos y paseo junto al río', 95, 'M70 300 L300 280 L322 402 L80 416Z', '{70,275,255,145}', 190, 312),
  ('chiado', 'lis', 'Chiado y Bairro Alto', 'Vida nocturna, librerías, miradores', 120, 'M515 212 L640 200 L655 332 L562 350 L512 300Z', '{505,195,155,160}', 582, 236),
  ('baixa', 'lis', 'Baixa', 'Centro, plazas y tranvías', 45, 'M640 200 L716 205 L720 378 L656 386 L655 332Z', '{636,196,90,195}', 684, 226),
  ('alfama', 'lis', 'Alfama', 'Fado, callejones y castillo', 90, 'M716 205 L852 194 L884 340 L722 372Z', '{712,190,176,186}', 800, 225)
on conflict (id) do nothing;

insert into public.places (id, barrio_id, category, name, kind, stars, price_label, price, map_x, map_y) values
  ('a1', 'alfama', 'hotel', 'Casa do Miradouro', 'Hotel boutique', 4, '$140–190 / noche', 165, 780, 260),
  ('a2', 'alfama', 'comer', 'Tasca da Sé', 'Cocina portuguesa', null, '$$ · ~$25', 25, 748, 318),
  ('a3', 'alfama', 'bar', 'Fado na Rua', 'Bar de fado en vivo', null, '$$ · cover ~$20', 20, 812, 330),
  ('a4', 'alfama', 'museo', 'Museu do Fado', 'Museo', null, 'Entrada ~$6', 6, 850, 300),
  ('a5', 'alfama', 'lugar', 'Castelo de São Jorge', 'Castillo y mirador', null, 'Entrada ~$17', 17, 760, 240),
  ('a6', 'alfama', 'lugar', 'Miradouro de Santa Luzia', 'Mirador', null, 'Gratis', 0, 820, 270),
  ('b1', 'baixa', 'hotel', 'Hotel Praça Real', 'Hotel de lujo', 5, '$260–380 / noche', 320, 690, 290),
  ('b2', 'baixa', 'hotel', 'Rossio Hostel & Suites', 'Hostal', 2, '$45–80 / noche', 60, 672, 240),
  ('b3', 'baixa', 'comer', 'Cervejaria do Rossio', 'Mariscos', null, '$$$ · ~$45', 45, 700, 255),
  ('b4', 'baixa', 'lugar', 'Praça do Comércio', 'Plaza', null, 'Gratis', 0, 690, 365),
  ('b5', 'baixa', 'lugar', 'Elevador de Santa Justa', 'Elevador histórico', null, 'Ticket ~$6', 6, 664, 270),
  ('b6', 'baixa', 'museo', 'MUDE · Museo del Diseño', 'Museo', null, 'Gratis', 0, 700, 330),
  ('c1', 'chiado', 'hotel', 'Chiado Loft Hotel', 'Hotel', 4, '$150–220 / noche', 185, 600, 300),
  ('c2', 'chiado', 'bar', 'Terraço Bairro Alto', 'Bar en azotea', null, '$$ · cócteles ~$12', 12, 560, 250),
  ('c3', 'chiado', 'bar', 'Taberna das Escadinhas', 'Bar de barrio', null, '$ · ~$6', 6, 540, 290),
  ('c4', 'chiado', 'comer', 'Mesa do Chiado', 'Cocina de autor', null, '$$$ · ~$55', 55, 625, 330),
  ('c5', 'chiado', 'museo', 'Museo de Arte Contemporáneo', 'Museo', null, 'Entrada ~$5', 5, 630, 265),
  ('c6', 'chiado', 'lugar', 'Miradouro de São Pedro de Alcântara', 'Mirador', null, 'Gratis', 0, 600, 225),
  ('d1', 'belem', 'hotel', 'Belém Riverside Hotel', 'Hotel', 3, '$95–140 / noche', 118, 140, 330),
  ('d2', 'belem', 'comer', 'Pastelaria do Mosteiro', 'Pastelería', null, '$ · ~$5', 5, 220, 320),
  ('d3', 'belem', 'museo', 'Mosteiro dos Jerónimos', 'Monasterio', null, 'Entrada ~$12', 12, 250, 345),
  ('d4', 'belem', 'museo', 'MAAT', 'Museo de arte y tecnología', null, 'Entrada ~$11', 11, 290, 385),
  ('d5', 'belem', 'lugar', 'Torre de Belém', 'Monumento', null, 'Entrada ~$9', 9, 110, 395),
  ('d6', 'belem', 'lugar', 'Padrão dos Descobrimentos', 'Monumento', null, 'Entrada ~$7', 7, 205, 385)
on conflict (id) do nothing;
