package com.math.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 学生端左侧导航展示开关：我的旅程 / 模拟练习。
 */
@Data
@TableName("student_nav_switch")
public class StudentNavSwitch {

    @TableId(type = IdType.AUTO)
    private Long id;

    /** JOURNEY / STUDY */
    private String navCode;

    private String navName;

    /** 1 展示，0 隐藏 */
    private Integer visible;

    private LocalDateTime updateTime;
}
