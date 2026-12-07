package com.math.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Controller;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseBody;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * 管理员数据清理：仅清理学生提交的记录，不删除题目/用户。
 */
@Controller
@RequestMapping("/admin/data")
public class AdminDataController {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @PostMapping("/clean")
    @ResponseBody
    @Transactional
    public Map<String, Object> clean() {
        int shelf = jdbcTemplate.update("DELETE FROM shelf_answer WHERE id > 0");
        int shelfNew = jdbcTemplate.update("DELETE FROM shelf_new_answer WHERE id > 0");
        int equation = jdbcTemplate.update("DELETE FROM equation_answer WHERE id > 0");
        int variation = jdbcTemplate.update("DELETE FROM variation_answer WHERE id > 0");
        //int modules = jdbcTemplate.update("UPDATE module_switch SET enabled = 0");

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("success", true);
        result.put("shelf", shelf);
        result.put("shelfNew", shelfNew);
        result.put("equation", equation);
        result.put("variation", variation);
        //result.put("modules", modules);
        result.put("message", "数据清理完成");
        return result;
    }
}
