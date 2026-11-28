package com.math.security;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.userdetails.User;

import java.util.List;

/**
 * 登录用户：在 Spring Security 的 User 基础上带上昵称，页面上可以直接读取 principal.nickname。
 */
public class LoginUser extends User {

    private final String nickname;

    public LoginUser(String username, String password, boolean enabled, String role, String nickname) {
        super(username, password, enabled, true, true, true, authorities(role));
        this.nickname = (nickname != null && !nickname.trim().isEmpty()) ? nickname.trim() : username;
    }

    private static List<GrantedAuthority> authorities(String role) {
        String normalized = (role == null || role.trim().isEmpty()) ? "STUDENT" : role.trim();
        return AuthorityUtils.createAuthorityList("ROLE_" + normalized);
    }

    public String getNickname() {
        return nickname;
    }
}
