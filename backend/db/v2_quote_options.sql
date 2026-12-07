-- Additive migration for databases that already have db/setup.sql.
CREATE TABLE IF NOT EXISTS service_extra (
    service_code VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    code VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    name VARCHAR(60) NOT NULL,
    description VARCHAR(200) NOT NULL,
    unit VARCHAR(8) NOT NULL,
    unit_price DECIMAL(8,2) NOT NULL,
    included BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY(service_code,code),
    FOREIGN KEY(service_code) REFERENCES cleaning_service(code),
    CHECK(unit_price>=0 AND (included OR unit_price>0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO service_extra(service_code,code,name,description,unit,unit_price)
SELECT s.code,e.code,e.name,e.description,e.unit,e.price
FROM cleaning_service s CROSS JOIN (
    SELECT 'FRIDGE' code,'空冰箱内部清洁' name,'需提前清空；清洁内壁、隔板和抽屉。' description,'台' unit,30.00 price
    UNION ALL SELECT 'OVEN','空烤箱内胆清洁','清洁内胆、烤架和接渣盘，不拆机器。','台',35.00
    UNION ALL SELECT 'MATTRESS','床垫双面吸尘','吸除一张床垫正反面及边缘的灰尘。','张',25.00
) e
WHERE s.code IN ('DAILY','DEEP','MOVE_IN')
  AND NOT EXISTS (SELECT 1 FROM service_extra x WHERE x.service_code=s.code AND x.code=e.code);
