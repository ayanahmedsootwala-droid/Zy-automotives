
-- Add new Chinese and other brands popular in Pakistan market
INSERT INTO car_brands (name, logo_url, is_featured, sort_order) VALUES
('JETOUR',      NULL, false, 100),
('Deepal',      NULL, false, 101),
('SAIC',        NULL, false, 102),
('GAC',         NULL, false, 103),
('GWM',         NULL, false, 104),
('Neta',        NULL, false, 105),
('Xpeng',       NULL, false, 106),
('Li Auto',     NULL, false, 107),
('Nio',         NULL, false, 108),
('Lynk & Co',   NULL, false, 109),
('Avatr',       NULL, false, 110),
('AITO',        NULL, false, 111),
('IM Motors',   NULL, false, 112),
('Leapmotor',   NULL, false, 113),
('Zeekr',       NULL, false, 114),
('Wuling',      NULL, false, 115),
('Baojun',      NULL, false, 116),
('Roewe',       NULL, false, 117),
('Zotye',       NULL, false, 118),
('Lifan',       NULL, false, 119),
('BAIC',        NULL, false, 120),
('SWM',         NULL, false, 121),
('Dongfeng',    NULL, false, 122),
('JAC',         NULL, false, 123)
ON CONFLICT DO NOTHING;

-- Add "Other" option to car_brands if not exists
INSERT INTO car_brands (name, logo_url, is_featured, sort_order) VALUES
('Other', NULL, false, 9999)
ON CONFLICT DO NOTHING;
