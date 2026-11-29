package com.math.dto;

import lombok.Data;

import java.util.List;

/**
 * 智慧改造 new · 学生提交的选择
 */
@Data
public class ShelfNewAnswerForm {

    /** 选中的选项，如 ["A","C"] */
    private List<String> choices;
}
