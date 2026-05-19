
-- =====================================================================
-- INSERT additional brands (28 onwards, skip existing ones)
-- =====================================================================
INSERT INTO car_brands (name, is_featured, sort_order) VALUES
  ('Volkswagen', false, 28),
  ('Ford', false, 29),
  ('Land Rover', false, 30),
  ('Porsche', false, 31),
  ('Jaguar', false, 32),
  ('Jeep', false, 33),
  ('Volvo', false, 34),
  ('Haval', true, 35),
  ('Chery', false, 36),
  ('Geely', false, 37),
  ('United', false, 38),
  ('Regal', false, 39),
  ('Sazgar', false, 40),
  ('Master', false, 41),
  ('Foton', false, 42),
  ('Dongfeng', false, 43)
ON CONFLICT DO NOTHING;

-- =====================================================================
-- Helper: insert models for each new brand
-- =====================================================================

-- Volkswagen
WITH b AS (SELECT id FROM car_brands WHERE name='Volkswagen' LIMIT 1)
INSERT INTO car_models (brand_id, name)
SELECT b.id, m FROM b, (VALUES
  ('Polo'),('Golf'),('Passat'),('Tiguan'),('Touareg'),('Phaeton'),('Jetta'),('Beetle')
) AS t(m) ON CONFLICT DO NOTHING;

-- Ford
WITH b AS (SELECT id FROM car_brands WHERE name='Ford' LIMIT 1)
INSERT INTO car_models (brand_id, name)
SELECT b.id, m FROM b, (VALUES
  ('Ranger'),('Everest'),('Explorer'),('F-150'),('Mustang'),('Fusion'),('Focus'),('EcoSport')
) AS t(m) ON CONFLICT DO NOTHING;

-- Land Rover
WITH b AS (SELECT id FROM car_brands WHERE name='Land Rover' LIMIT 1)
INSERT INTO car_models (brand_id, name)
SELECT b.id, m FROM b, (VALUES
  ('Defender'),('Discovery'),('Discovery Sport'),('Range Rover'),('Range Rover Sport'),('Range Rover Evoque'),('Range Rover Velar'),('Freelander')
) AS t(m) ON CONFLICT DO NOTHING;

-- Porsche
WITH b AS (SELECT id FROM car_brands WHERE name='Porsche' LIMIT 1)
INSERT INTO car_models (brand_id, name)
SELECT b.id, m FROM b, (VALUES
  ('Cayenne'),('Macan'),('Panamera'),('Taycan'),('911'),('Boxster'),('Cayman')
) AS t(m) ON CONFLICT DO NOTHING;

-- Jaguar
WITH b AS (SELECT id FROM car_brands WHERE name='Jaguar' LIMIT 1)
INSERT INTO car_models (brand_id, name)
SELECT b.id, m FROM b, (VALUES
  ('XF'),('XE'),('XJ'),('F-Pace'),('E-Pace'),('I-Pace'),('F-Type')
) AS t(m) ON CONFLICT DO NOTHING;

-- Jeep
WITH b AS (SELECT id FROM car_brands WHERE name='Jeep' LIMIT 1)
INSERT INTO car_models (brand_id, name)
SELECT b.id, m FROM b, (VALUES
  ('Wrangler'),('Cherokee'),('Grand Cherokee'),('Compass'),('Renegade'),('Gladiator')
) AS t(m) ON CONFLICT DO NOTHING;

-- Volvo
WITH b AS (SELECT id FROM car_brands WHERE name='Volvo' LIMIT 1)
INSERT INTO car_models (brand_id, name)
SELECT b.id, m FROM b, (VALUES
  ('XC40'),('XC60'),('XC90'),('S60'),('S90'),('V60'),('V90 Cross Country')
) AS t(m) ON CONFLICT DO NOTHING;

-- Haval
WITH b AS (SELECT id FROM car_brands WHERE name='Haval' LIMIT 1)
INSERT INTO car_models (brand_id, name)
SELECT b.id, m FROM b, (VALUES
  ('H6'),('H9'),('Jolion'),('Dargo'),('Big Dog')
) AS t(m) ON CONFLICT DO NOTHING;

-- Chery
WITH b AS (SELECT id FROM car_brands WHERE name='Chery' LIMIT 1)
INSERT INTO car_models (brand_id, name)
SELECT b.id, m FROM b, (VALUES
  ('Tiggo 4'),('Tiggo 7'),('Tiggo 8'),('Arrizo 5'),('Arrizo 6')
) AS t(m) ON CONFLICT DO NOTHING;

-- Geely
WITH b AS (SELECT id FROM car_brands WHERE name='Geely' LIMIT 1)
INSERT INTO car_models (brand_id, name)
SELECT b.id, m FROM b, (VALUES
  ('Coolray'),('Emgrand'),('Tugella'),('Azkarra'),('Okavango')
) AS t(m) ON CONFLICT DO NOTHING;

-- United
WITH b AS (SELECT id FROM car_brands WHERE name='United' LIMIT 1)
INSERT INTO car_models (brand_id, name)
SELECT b.id, m FROM b, (VALUES
  ('Bravo'),('Alpha'),('US 30'),('US 45')
) AS t(m) ON CONFLICT DO NOTHING;

-- Regal
WITH b AS (SELECT id FROM car_brands WHERE name='Regal' LIMIT 1)
INSERT INTO car_models (brand_id, name)
SELECT b.id, m FROM b, (VALUES
  ('Frontier'),('Cruiser 2'),('Raptor 7')
) AS t(m) ON CONFLICT DO NOTHING;

-- Sazgar
WITH b AS (SELECT id FROM car_brands WHERE name='Sazgar' LIMIT 1)
INSERT INTO car_models (brand_id, name)
SELECT b.id, m FROM b, (VALUES
  ('Abad'),('BAIC X25'),('BAIC BJ40')
) AS t(m) ON CONFLICT DO NOTHING;

-- Master
WITH b AS (SELECT id FROM car_brands WHERE name='Master' LIMIT 1)
INSERT INTO car_models (brand_id, name)
SELECT b.id, m FROM b, (VALUES
  ('Changan Star'),('Cargo Van'),('Pickup')
) AS t(m) ON CONFLICT DO NOTHING;

-- Foton
WITH b AS (SELECT id FROM car_brands WHERE name='Foton' LIMIT 1)
INSERT INTO car_models (brand_id, name)
SELECT b.id, m FROM b, (VALUES
  ('Tunland'),('Toano'),('View CS2')
) AS t(m) ON CONFLICT DO NOTHING;

-- Dongfeng
WITH b AS (SELECT id FROM car_brands WHERE name='Dongfeng' LIMIT 1)
INSERT INTO car_models (brand_id, name)
SELECT b.id, m FROM b, (VALUES
  ('Glory 580'),('AX7'),('580 Pro')
) AS t(m) ON CONFLICT DO NOTHING;

-- =====================================================================
-- Add models that may be missing from EXISTING brands
-- =====================================================================

-- Toyota extras
WITH b AS (SELECT id FROM car_brands WHERE name='Toyota' LIMIT 1)
INSERT INTO car_models (brand_id, name)
SELECT b.id, m FROM b, (VALUES
  ('Granvia'),('Vellfire'),('Alphard'),('4Runner'),('Sequoia'),('Tacoma'),('Dyna')
) AS t(m) ON CONFLICT DO NOTHING;

-- Honda extras
WITH b AS (SELECT id FROM car_brands WHERE name='Honda' LIMIT 1)
INSERT INTO car_models (brand_id, name)
SELECT b.id, m FROM b, (VALUES
  ('Pilot'),('Ridgeline'),('Passport'),('Odyssey'),('Element')
) AS t(m) ON CONFLICT DO NOTHING;

-- Suzuki extras
WITH b AS (SELECT id FROM car_brands WHERE name='Suzuki' LIMIT 1)
INSERT INTO car_models (brand_id, name)
SELECT b.id, m FROM b, (VALUES
  ('Celerio'),('Baleno'),('S-Cross'),('Vitara'),('Grand Vitara'),('Carry')
) AS t(m) ON CONFLICT DO NOTHING;

-- KIA extras
WITH b AS (SELECT id FROM car_brands WHERE name='KIA' LIMIT 1)
INSERT INTO car_models (brand_id, name)
SELECT b.id, m FROM b, (VALUES
  ('Telluride'),('Mohave'),('Stinger'),('EV6')
) AS t(m) ON CONFLICT DO NOTHING;

-- Hyundai extras
WITH b AS (SELECT id FROM car_brands WHERE name='Hyundai' LIMIT 1)
INSERT INTO car_models (brand_id, name)
SELECT b.id, m FROM b, (VALUES
  ('Staria'),('Palisade'),('Nexo'),('Ioniq 6')
) AS t(m) ON CONFLICT DO NOTHING;

-- Mercedes-Benz extras
WITH b AS (SELECT id FROM car_brands WHERE name='Mercedes-Benz' LIMIT 1)
INSERT INTO car_models (brand_id, name)
SELECT b.id, m FROM b, (VALUES
  ('GLA'),('GLB'),('CLA'),('G Class'),('V Class'),('EQS'),('EQE')
) AS t(m) ON CONFLICT DO NOTHING;

-- BMW extras
WITH b AS (SELECT id FROM car_brands WHERE name='BMW' LIMIT 1)
INSERT INTO car_models (brand_id, name)
SELECT b.id, m FROM b, (VALUES
  ('X1'),('X6'),('X7'),('2 Series'),('4 Series'),('6 Series'),('iX'),('i4')
) AS t(m) ON CONFLICT DO NOTHING;

-- Audi extras
WITH b AS (SELECT id FROM car_brands WHERE name='Audi' LIMIT 1)
INSERT INTO car_models (brand_id, name)
SELECT b.id, m FROM b, (VALUES
  ('A1'),('A5'),('A7'),('A8'),('Q2'),('Q3'),('Q8'),('TT')
) AS t(m) ON CONFLICT DO NOTHING;

-- Lexus extras
WITH b AS (SELECT id FROM car_brands WHERE name='Lexus' LIMIT 1)
INSERT INTO car_models (brand_id, name)
SELECT b.id, m FROM b, (VALUES
  ('UX'),('NX'),('LS'),('LC'),('RC')
) AS t(m) ON CONFLICT DO NOTHING;

-- MG extras
WITH b AS (SELECT id FROM car_brands WHERE name='MG' LIMIT 1)
INSERT INTO car_models (brand_id, name)
SELECT b.id, m FROM b, (VALUES
  ('MG3'),('One'),('Pilot'),('VS')
) AS t(m) ON CONFLICT DO NOTHING;

-- Changan extras
WITH b AS (SELECT id FROM car_brands WHERE name='Changan' LIMIT 1)
INSERT INTO car_models (brand_id, name)
SELECT b.id, m FROM b, (VALUES
  ('Oshan X7 Plus'),('Uni-K'),('Deepal S7'),('Hunter')
) AS t(m) ON CONFLICT DO NOTHING;

-- =====================================================================
-- VARIANTS for new brand models
-- =====================================================================

-- Volkswagen Polo
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Volkswagen' AND cm.name='Polo' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('1.0 TSI'),('1.6 Comfortline'),('GTI')) AS t(v) ON CONFLICT DO NOTHING;

-- Volkswagen Golf
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Volkswagen' AND cm.name='Golf' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('1.4 TSI'),('GTI'),('R')) AS t(v) ON CONFLICT DO NOTHING;

-- Volkswagen Tiguan
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Volkswagen' AND cm.name='Tiguan' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('Comfortline'),('Highline'),('R-Line')) AS t(v) ON CONFLICT DO NOTHING;

-- Volkswagen Passat
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Volkswagen' AND cm.name='Passat' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('1.8 TSI'),('2.0 TSI'),('GTE')) AS t(v) ON CONFLICT DO NOTHING;

-- Ford Ranger
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Ford' AND cm.name='Ranger' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('XL'),('XLT'),('Wildtrak'),('Raptor')) AS t(v) ON CONFLICT DO NOTHING;

-- Ford Everest
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Ford' AND cm.name='Everest' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('Ambiente'),('Trend'),('Titanium'),('Sport')) AS t(v) ON CONFLICT DO NOTHING;

-- Ford Explorer
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Ford' AND cm.name='Explorer' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('Base'),('XLT'),('Limited'),('ST')) AS t(v) ON CONFLICT DO NOTHING;

-- Land Rover Defender
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Land Rover' AND cm.name='Defender' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('90 SE'),('110 SE'),('110 HSE'),('110 X')) AS t(v) ON CONFLICT DO NOTHING;

-- Land Rover Range Rover
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Land Rover' AND cm.name='Range Rover' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('HSE'),('Autobiography'),('SV'),('PHEV')) AS t(v) ON CONFLICT DO NOTHING;

-- Land Rover Range Rover Sport
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Land Rover' AND cm.name='Range Rover Sport' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('SE'),('HSE'),('Autobiography'),('SVR')) AS t(v) ON CONFLICT DO NOTHING;

-- Land Rover Discovery
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Land Rover' AND cm.name='Discovery' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('S'),('SE'),('HSE'),('R-Dynamic')) AS t(v) ON CONFLICT DO NOTHING;

-- Porsche Cayenne
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Porsche' AND cm.name='Cayenne' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('Base'),('S'),('GTS'),('Turbo'),('E-Hybrid')) AS t(v) ON CONFLICT DO NOTHING;

-- Porsche Macan
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Porsche' AND cm.name='Macan' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('Base'),('S'),('GTS'),('Turbo')) AS t(v) ON CONFLICT DO NOTHING;

-- Jeep Wrangler
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Jeep' AND cm.name='Wrangler' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('Sport'),('Sahara'),('Rubicon'),('4xe')) AS t(v) ON CONFLICT DO NOTHING;

-- Jeep Grand Cherokee
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Jeep' AND cm.name='Grand Cherokee' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('Laredo'),('Limited'),('Overland'),('Summit')) AS t(v) ON CONFLICT DO NOTHING;

-- Volvo XC60
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Volvo' AND cm.name='XC60' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('Momentum'),('R-Design'),('Inscription'),('Recharge')) AS t(v) ON CONFLICT DO NOTHING;

-- Volvo XC90
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Volvo' AND cm.name='XC90' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('Momentum'),('R-Design'),('Inscription'),('Recharge')) AS t(v) ON CONFLICT DO NOTHING;

-- Haval H6
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Haval' AND cm.name='H6' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('1.5T Comfort'),('1.5T Lux'),('2.0T HEV')) AS t(v) ON CONFLICT DO NOTHING;

-- Haval Jolion
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Haval' AND cm.name='Jolion' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('Comfort'),('Lux'),('HEV')) AS t(v) ON CONFLICT DO NOTHING;

-- Haval H9
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Haval' AND cm.name='H9' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('2.0T 4WD'),('Ultra 4WD')) AS t(v) ON CONFLICT DO NOTHING;

-- Chery Tiggo 8
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Chery' AND cm.name='Tiggo 8' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('Comfort'),('Luxury'),('Platinum')) AS t(v) ON CONFLICT DO NOTHING;

-- Chery Tiggo 7
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Chery' AND cm.name='Tiggo 7' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('Comfort'),('Luxury')) AS t(v) ON CONFLICT DO NOTHING;

-- Chery Arrizo 5
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Chery' AND cm.name='Arrizo 5' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('MT'),('CVT'),('Turbo')) AS t(v) ON CONFLICT DO NOTHING;

-- Geely Coolray
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Geely' AND cm.name='Coolray' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('Comfort'),('Sport'),('Premium')) AS t(v) ON CONFLICT DO NOTHING;

-- Geely Emgrand
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Geely' AND cm.name='Emgrand' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('1.5 MT'),('1.5 CVT'),('1.8 CVT')) AS t(v) ON CONFLICT DO NOTHING;

-- United Bravo
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='United' AND cm.name='Bravo' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('MT'),('AGS')) AS t(v) ON CONFLICT DO NOTHING;

-- United Alpha
WITH m AS (SELECT cm.id FROM car_brands cb JOIN car_models cm ON cm.brand_id=cb.id WHERE cb.name='United' AND cm.name='Alpha' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('MT')) AS t(v) ON CONFLICT DO NOTHING;

-- Regal Frontier
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Regal' AND cm.name='Frontier' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('1.0L'),('1.3L')) AS t(v) ON CONFLICT DO NOTHING;

-- =====================================================================
-- VARIANTS for existing brand new models
-- =====================================================================

-- Toyota Granvia
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Toyota' AND cm.name='Granvia' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('GX'),('VX')) AS t(v) ON CONFLICT DO NOTHING;

-- Toyota Vellfire
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Toyota' AND cm.name='Vellfire' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('2.5 Hybrid'),('3.5 Executive Lounge')) AS t(v) ON CONFLICT DO NOTHING;

-- Toyota Alphard
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Toyota' AND cm.name='Alphard' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('2.5 SC'),('3.5 Executive Lounge')) AS t(v) ON CONFLICT DO NOTHING;

-- Honda Pilot
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Honda' AND cm.name='Pilot' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('EX-L'),('Touring')) AS t(v) ON CONFLICT DO NOTHING;

-- Suzuki Baleno
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Suzuki' AND cm.name='Baleno' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('MT'),('AT'),('RS')) AS t(v) ON CONFLICT DO NOTHING;

-- Suzuki Vitara
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Suzuki' AND cm.name='Vitara' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('GL MT'),('GL AT'),('Boosterjet')) AS t(v) ON CONFLICT DO NOTHING;

-- Suzuki Grand Vitara
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Suzuki' AND cm.name='Grand Vitara' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('JLX'),('JLX-L')) AS t(v) ON CONFLICT DO NOTHING;

-- Suzuki Celerio
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Suzuki' AND cm.name='Celerio' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('MT'),('AT')) AS t(v) ON CONFLICT DO NOTHING;

-- KIA Stinger
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='KIA' AND cm.name='Stinger' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('2.0T Premium'),('3.3T GT')) AS t(v) ON CONFLICT DO NOTHING;

-- KIA Telluride
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='KIA' AND cm.name='Telluride' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('LX'),('EX'),('SX'),('X-Line')) AS t(v) ON CONFLICT DO NOTHING;

-- KIA EV6
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='KIA' AND cm.name='EV6' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('Standard RWD'),('Long Range AWD'),('GT')) AS t(v) ON CONFLICT DO NOTHING;

-- Hyundai Palisade
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Hyundai' AND cm.name='Palisade' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('SE'),('SEL'),('Calligraphy')) AS t(v) ON CONFLICT DO NOTHING;

-- Hyundai Staria
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Hyundai' AND cm.name='Staria' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('Premium'),('Lounge')) AS t(v) ON CONFLICT DO NOTHING;

-- Mercedes-Benz GLA
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Mercedes-Benz' AND cm.name='GLA' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('GLA 200'),('GLA 250'),('GLA 35 AMG')) AS t(v) ON CONFLICT DO NOTHING;

-- Mercedes-Benz G Class
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Mercedes-Benz' AND cm.name='G Class' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('G 350d'),('G 500'),('G 63 AMG')) AS t(v) ON CONFLICT DO NOTHING;

-- BMW X6
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='BMW' AND cm.name='X6' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('xDrive30i'),('xDrive40i'),('M Competition')) AS t(v) ON CONFLICT DO NOTHING;

-- BMW X7
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='BMW' AND cm.name='X7' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('xDrive40i'),('M60i')) AS t(v) ON CONFLICT DO NOTHING;

-- BMW iX
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='BMW' AND cm.name='iX' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('xDrive40'),('xDrive50'),('M60')) AS t(v) ON CONFLICT DO NOTHING;

-- Audi Q8
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Audi' AND cm.name='Q8' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('55 TFSI'),('SQ8'),('RS Q8')) AS t(v) ON CONFLICT DO NOTHING;

-- MG HS (additional)
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='MG' AND cm.name='HS' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('1.5T Excite'),('1.5T Essence'),('PHEV')) AS t(v) ON CONFLICT DO NOTHING;

-- MG ZS EV
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='MG' AND cm.name='ZS' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('Classic MT'),('Classic AT'),('EV Standard Range'),('EV Long Range')) AS t(v) ON CONFLICT DO NOTHING;

-- Changan Alsvin (additional)
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Changan' AND cm.name='Alsvin' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('1.4 Comfort'),('1.5 Lumiere'),('1.5 CVT')) AS t(v) ON CONFLICT DO NOTHING;

-- Changan Oshan X7
WITH m AS (SELECT cm.id FROM car_models cm JOIN car_brands cb ON cm.brand_id=cb.id WHERE cb.name='Changan' AND cm.name='Oshan X7' LIMIT 1)
INSERT INTO car_variants (model_id, name)
SELECT m.id, v FROM m, (VALUES ('1.5T Comfort'),('2.0T FutureSense')) AS t(v) ON CONFLICT DO NOTHING;
