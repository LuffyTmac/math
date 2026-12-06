package com.math.controller;

import com.math.service.StudentNavSwitchService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ResponseBody;
import org.springframework.stereotype.Controller;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * 供学生静态练习页动态判断两个导航是否展示。
 */
@Controller
public class StudentNavStatusController {

    @Autowired
    private StudentNavSwitchService studentNavSwitchService;

    @GetMapping("/student-nav/status")
    @ResponseBody
    public Map<String, Object> status() {
        Map<String, Object> result = new LinkedHashMap<>();
        try {
            result.put("journeyVisible",
                    studentNavSwitchService.isVisible(StudentNavSwitchService.JOURNEY));
            result.put("studyVisible",
                    studentNavSwitchService.isVisible(StudentNavSwitchService.STUDY));
        } catch (Exception e) {
            result.put("journeyVisible", true);
            result.put("studyVisible", true);
        }
        return result;
    }
}
