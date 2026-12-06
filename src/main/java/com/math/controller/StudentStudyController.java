package com.math.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;

/**
 * 学生端「我的学习」：纯前端静态练习流程，不读写数据库。
 */
@Controller
@RequestMapping("/study")
public class StudentStudyController {

    @GetMapping
    public String home() {
        return "student/study/home";
    }

    @GetMapping("/learn")
    public String learn() {
        return "student/study/learn";
    }

    @GetMapping("/write")
    public String writeLegacy() {
        return "redirect:/study/learn";
    }

    @GetMapping("/fill")
    public String fill() {
        return "student/study/fill";
    }

    @GetMapping("/judge")
    public String judge() {
        return "student/study/judge";
    }
}
