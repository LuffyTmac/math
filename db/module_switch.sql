-- 后台首页：写一写 / 填一填 / 判一判 开放开关
CREATE TABLE IF NOT EXISTS module_switch (
    id BIGINT NOT NULL AUTO_INCREMENT,
    module_code VARCHAR(32) NOT NULL,
    module_name VARCHAR(64) NOT NULL,
    enabled TINYINT NOT NULL DEFAULT 0,
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_module_code (module_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO module_switch(module_code, module_name, enabled) VALUES
    ('EQUATION', '写一写', 0),
    ('FILL', '填一填', 0),
    ('JUDGE', '判一判', 0)
ON DUPLICATE KEY UPDATE module_name = VALUES(module_name);
