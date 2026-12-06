package com.math.config;

import com.math.service.StudentNavSwitchService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ModelAttribute;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * 让公共侧边栏在每个页面都能读取学生导航展示状态。
 */
@ControllerAdvice
public class StudentNavModelAdvice {

    @Autowired
    private StudentNavSwitchService studentNavSwitchService;

    @ModelAttribute("studentNavVisible")
    public Map<String, Boolean> studentNavVisible() {
        try {
            return studentNavSwitchService.visibleMap();
        } catch (Exception e) {
            Map<String, Boolean> fallback = new LinkedHashMap<>();
            fallback.put(StudentNavSwitchService.JOURNEY, true);
            fallback.put(StudentNavSwitchService.STUDY, true);
            return fallback;
        }
    }
}
