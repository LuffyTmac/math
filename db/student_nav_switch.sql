-- 学生端左侧导航展示开关：我的旅程 / 模拟练习
CREATE TABLE IF NOT EXISTS student_nav_switch (
    id BIGINT NOT NULL AUTO_INCREMENT,
    nav_code VARCHAR(32) NOT NULL,
    nav_name VARCHAR(64) NOT NULL,
    visible TINYINT NOT NULL DEFAULT 1,
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_nav_code (nav_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO student_nav_switch(nav_code, nav_name, visible) VALUES
    ('JOURNEY', '我的旅程', 1),
    ('STUDY', '模拟练习', 1)
ON DUPLICATE KEY UPDATE nav_name = VALUES(nav_name);
