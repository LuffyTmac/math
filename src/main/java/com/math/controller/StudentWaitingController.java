package com.math.controller;

import com.math.service.StudentNavSwitchService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * 学生端两个导航都隐藏时的等待页。
 */
@Controller
public class StudentWaitingController {

    @Autowired
    private StudentNavSwitchService studentNavSwitchService;

    @GetMapping("/waiting")
    public String waiting() {
        try {
            if (!studentNavSwitchService.bothHidden()) {
                return "redirect:" + studentNavSwitchService.defaultStudentPath();
            }
        } catch (Exception ignored) {
            // 数据异常时不阻塞页面
        }
        return "student/waiting";
    }
}
