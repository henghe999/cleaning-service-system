-- Run once in an empty project database, using a schema owner.
CREATE TABLE cleaning_service (
    code VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    name VARCHAR(60) NOT NULL,
    billing_mode ENUM('TIME_PACKAGE','AREA') NOT NULL,
    description VARCHAR(255) NOT NULL,
    area_unit_price DECIMAL(8,2),
    sort_order SMALLINT NOT NULL,
    CHECK ((billing_mode='AREA' AND area_unit_price IS NOT NULL AND area_unit_price>0)
        OR (billing_mode='TIME_PACKAGE' AND area_unit_price IS NULL))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE time_package (
    service_code VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    code VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    hours SMALLINT NOT NULL CHECK (hours>0),
    price DECIMAL(8,2) NOT NULL CHECK (price>0),
    PRIMARY KEY (service_code,code),
    FOREIGN KEY (service_code) REFERENCES cleaning_service(code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

START TRANSACTION;
INSERT INTO cleaning_service VALUES
    ('DAILY','日常保洁','TIME_PACKAGE','按固定时长套餐预约，适合日常维护。',NULL,1),
    ('DEEP','深度保洁','AREA','按房屋面积计价，适合需要集中清洁的住宅。',6.50,2),
    ('MOVE_IN','新房开荒保洁','AREA','按房屋面积计价，可由公司安排多名保洁员同时上门。',9.00,3);
INSERT INTO time_package VALUES ('DAILY','H3',3,120.00),('DAILY','H4',4,156.00);
COMMIT;
