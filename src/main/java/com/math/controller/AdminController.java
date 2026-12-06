package com.math.controller;

import com.math.entity.ModuleSwitch;
import com.math.service.ModuleSwitchService;
import com.math.service.StudentNavSwitchService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;

import java.security.Principal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * 后台控制器
 * 访问其中的页面需要先登录（由 SecurityConfig 控制）。
 */
@Controller
public class AdminController {

    @Autowired
    private ModuleSwitchService moduleSwitchService;

    @Autowired
    private StudentNavSwitchService studentNavSwitchService;

    /**
     * 首页（需登录）
     * 登录成功后会跳转到此页面。当前仅展示基础信息，后期再扩展教学功能模块。
     */
    @GetMapping("/index")
    public String index(Model model, Principal principal) {
        String username = (principal != null) ? principal.getName() : "访客";
        model.addAttribute("username", username);
        model.addAttribute("title", "数学教学后台");

        List<ModuleSwitch> switches = moduleSwitchService.listAll();
        Map<String, Boolean> moduleEnabled = new HashMap<>();
        for (ModuleSwitch item : switches) {
            moduleEnabled.put(item.getModuleCode(),
                    item.getEnabled() != null && item.getEnabled() == 1);
        }
        model.addAttribute("moduleEnabled", moduleEnabled);
        return "index";
    }

    @PostMapping("/admin/module/start")
    public String startModule(@RequestParam("code") String code) {
        moduleSwitchService.start(code);
        return "redirect:/index?big=1";
    }

    @PostMapping("/admin/student-nav/toggle")
    public String toggleStudentNav(@RequestParam("code") String code) {
        studentNavSwitchService.toggle(code);
        return "redirect:/index?big=1";
    }}
