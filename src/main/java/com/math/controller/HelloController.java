package com.math.controller;

import cn.hutool.core.date.DateUtil;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * 公开测试控制器：/hello、/login。
 */
@Controller
public class HelloController {

    @GetMapping("/hello")
    public String hello(Model model) {
        model.addAttribute("now", DateUtil.now());
        return "hello";
    }

    /**
     * 登录页入口。
     * 已登录用户访问 /login 时直接回到自己的首页，避免“看到登录页就以为掉登录了”。
     */
    @GetMapping("/login")
    public String login(Authentication authentication) {
        if (authentication != null
                && authentication.isAuthenticated()
                && !(authentication instanceof AnonymousAuthenticationToken)) {
            boolean admin = false;
            if (authentication.getAuthorities() != null) {
                for (GrantedAuthority authority : authentication.getAuthorities()) {
                    String role = authority.getAuthority();
                    if ("ROLE_ADMIN".equals(role) || "ROLE_TEACHER".equals(role)) {
                        admin = true;
                        break;
                    }
                }
            }
            return "redirect:" + (admin ? "/index" : "/journey");
        }
        return "login";
    }
}
