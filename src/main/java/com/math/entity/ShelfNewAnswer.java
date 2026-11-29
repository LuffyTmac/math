package com.math.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 智慧改造 new · 学生选择（多选，存 A,B,C,D 的组合）
 */
@Data
@TableName("shelf_new_answer")
public class ShelfNewAnswer {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long studentId;

    private String studentName;

    /** 选择组合，例如 "A,C" */
    private String choices;

    private LocalDateTime createTime;

    private LocalDateTime updateTime;

    @TableLogic
    private Integer deleted;
}
