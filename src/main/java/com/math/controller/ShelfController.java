package com.math.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.math.entity.ShelfAnswer;
import com.math.entity.SysUser;
import com.math.mapper.ShelfAnswerMapper;
import com.math.mapper.SysUserMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;

import java.security.Principal;
import java.util.HashMap;
import java.util.Map;

/**
 * 改一改 · 学生端：调整左右书架，写出算式并提交。
 */
@Controller
public class ShelfController {

    @Autowired
    private ShelfAnswerMapper answerMapper;

    @Autowired
    private SysUserMapper sysUserMapper;

    @GetMapping("/learn/bookshelf")
    public String page(Principal principal, Model model) {
        SysUser me = currentUser(principal);
        boolean alreadySubmitted = false;
        if (me != null) {
            Long count = answerMapper.selectCount(new LambdaQueryWrapper<ShelfAnswer>()
                    .eq(ShelfAnswer::getStudentId, me.getId()));
            alreadySubmitted = count != null && count > 0;
        }
        model.addAttribute("me", me);
        model.addAttribute("alreadySubmitted", alreadySubmitted);
        return "student/bookshelf";
    }

    @PostMapping("/learn/bookshelf/submit")
    @ResponseBody
    public Map<String, Object> submit(@RequestParam(required = false) Integer leftLayers,
                                      @RequestParam(required = false) Integer leftBooks,
                                      @RequestParam(required = false) Integer rightLayers,
                                      @RequestParam(required = false) Integer rightBooks,
                                      @RequestParam(required = false) String expression,
                                      Principal principal) {
        if (!validCount(leftLayers) || !validCount(rightLayers)
                || !validCount(leftBooks) || !validCount(rightBooks)) {
            return fail("书架层数和每层格数都要大于 0 哦～");
        }
        String expr = expression == null ? "" : expression.trim();
        if (!StringUtils.hasText(expr)) {
            return fail("先写出你的算式再提交吧～");
        }
        if (expr.length() > 500) {
            return fail("算式太长了，精简一点吧～");
        }

        SysUser me = currentUser(principal);
        ShelfAnswer answer = new ShelfAnswer();
        answer.setLeftLayers(leftLayers);
        answer.setLeftBooks(leftBooks);
        answer.setRightLayers(rightLayers);
        answer.setRightBooks(rightBooks);
        answer.setExpression(expr);
        if (me != null) {
            answer.setStudentId(me.getId());
            answer.setStudentName(StringUtils.hasText(me.getNickname()) ? me.getNickname() : me.getUsername());
        }
        answerMapper.insert(answer);

        Map<String, Object> result = new HashMap<>();
        result.put("success", true);
        result.put("message", "提交成功！");
        result.put("id", answer.getId());
        result.put("expression", expr);
        result.put("totalBooks", leftLayers * leftBooks + rightLayers * rightBooks);
        return result;
    }

    private boolean validCount(Integer value) {
        return value != null && value >= 1;
    }

    private Map<String, Object> fail(String message) {
        Map<String, Object> result = new HashMap<>();
        result.put("success", false);
        result.put("message", message);
        return result;
    }

    private SysUser currentUser(Principal principal) {
        if (principal == null) {
            return null;
        }
        return sysUserMapper.selectOne(new LambdaQueryWrapper<SysUser>()
                .eq(SysUser::getUsername, principal.getName()));
    }
}
