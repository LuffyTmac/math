package com.math.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 后台首页模块开关：写一写、填一填、判一判。
 */
@Data
@TableName("module_switch")
public class ModuleSwitch {

    @TableId(type = IdType.AUTO)
    private Long id;

    /** EQUATION / FILL / JUDGE */
    private String moduleCode;

    private String moduleName;

    /** 0 关闭，1 打开 */
    private Integer enabled;

    private LocalDateTime updateTime;
}
