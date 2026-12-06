package com.math.controller;

import com.math.service.StudentNavSwitchService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;

/**
 * 学生端「我的学习」：纯前端静态练习流程，不读写数据库。
 */
@Controller
@RequestMapping("/study")
public class StudentStudyController {

    @Autowired
    private StudentNavSwitchService studentNavSwitchService;

    private String navRedirect() {
        try {
            if (!studentNavSwitchService.isVisible(StudentNavSwitchService.STUDY)) {
                if (studentNavSwitchService.isVisible(StudentNavSwitchService.JOURNEY)) {
                    return "redirect:/journey";
                }
                return "redirect:/waiting";
            }
        } catch (Exception ignored) {
            // 数据异常时保持原流程
        }
        return null;
    }

    @GetMapping
    public String home() {
        String redirect = navRedirect();
        if (redirect != null) return redirect;
        return "student/study/home";
    }

    @GetMapping("/learn")
    public String learn() {
        String redirect = navRedirect();
        if (redirect != null) return redirect;
        return "student/study/learn";
    }

    @GetMapping("/write")
    public String writeLegacy() {
        String redirect = navRedirect();
        if (redirect != null) return redirect;
        return "redirect:/study/learn";
    }

    @GetMapping("/fill")
    public String fill() {
        String redirect = navRedirect();
        if (redirect != null) return redirect;
        return "student/study/fill";
    }

    @GetMapping("/judge")
    public String judge() {
        String redirect = navRedirect();
        if (redirect != null) return redirect;
        return "student/study/judge";
    }
}
