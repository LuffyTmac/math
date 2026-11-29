package com.math.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.math.dto.ShelfNewAnswerForm;
import com.math.entity.ShelfNewAnswer;
import com.math.entity.SysUser;
import com.math.mapper.ShelfNewAnswerMapper;
import com.math.mapper.SysUserMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseBody;

import java.security.Principal;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * 智慧改造 new：学生多选提交 + 后台组合汇总看板。
 */
@Controller
public class ShelfNewController {

    /** 所有非空组合（按组合大小排序） */
    private static final String[] ALL_COMBOS = {
            "A", "B", "C", "D",
            "A,B", "A,C", "A,D", "B,C", "B,D", "C,D",
            "A,B,C", "A,B,D", "A,C,D", "B,C,D",
            "A,B,C,D"
    };

    @Autowired
    private ShelfNewAnswerMapper answerMapper;

    @Autowired
    private SysUserMapper sysUserMapper;

    @GetMapping("/learn/shelf-new")
    public String page() {
        return "student/shelf_new";
    }

    @PostMapping("/learn/shelf-new/submit")
    @ResponseBody
    public Map<String, Object> submit(@RequestBody ShelfNewAnswerForm form, Principal principal) {
        List<String> choices = canonicalChoices(form.getChoices());
        if (choices.isEmpty()) {
            return fail("先选一个你心中的答案哦～");
        }

        SysUser me = currentUser(principal);
        ShelfNewAnswer answer = new ShelfNewAnswer();
        answer.setChoices(String.join(",", choices));
        if (me != null) {
            answer.setStudentId(me.getId());
            answer.setStudentName(StringUtils.hasText(me.getNickname()) ? me.getNickname() : me.getUsername());
        }
        answerMapper.insert(answer);

        Map<String, Object> result = new HashMap<>();
        result.put("success", true);
        result.put("message", "已提交：" + String.join("、", choices));
        result.put("id", answer.getId());
        return result;
    }

    @GetMapping("/shelf-new/admin/board")
    public String board(Model model) {
        List<ShelfNewAnswer> all = answerMapper.selectList(
                new LambdaQueryWrapper<ShelfNewAnswer>()
                        .orderByDesc(ShelfNewAnswer::getId));

        Map<String, Integer> counts = new HashMap<>();
        Map<String, List<String>> nameMap = new HashMap<>();
        Map<String, Integer> nameCounts = new HashMap<>();
        Set<Long> students = new HashSet<>();

        for (ShelfNewAnswer a : all) {
            String key = String.join(",", canonicalChoices(splitChoices(a.getChoices())));
            if (key.isEmpty()) {
                continue;
            }
            counts.merge(key, 1, Integer::sum);
            if (a.getStudentId() != null) {
                students.add(a.getStudentId());
            }
            String name = StringUtils.hasText(a.getStudentName()) ? a.getStudentName() : "学生";
            List<String> names = nameMap.computeIfAbsent(key, k -> new ArrayList<>());
            if (!names.contains(name)) {
                names.add(name);
            }
            nameCounts.merge(key, 1, Integer::sum);
        }

        int total = all.size();
        List<Map<String, Object>> combos = new ArrayList<>();
        String topKey = "";
        int topCount = 0;

        // 只渲染真实出现过的组合，不再穷举 15 种
        List<String> keys = new ArrayList<>(counts.keySet());
        keys.sort((a, b) -> {
            int sa = a.split(",").length;
            int sb = b.split(",").length;
            if (sa != sb) {
                return Integer.compare(sa, sb);
            }
            return a.compareTo(b);
        });

        for (String key : keys) {
            int count = counts.getOrDefault(key, 0);
            if (count > topCount) {
                topCount = count;
                topKey = key;
            }
            List<String> allNames = nameMap.getOrDefault(key, new ArrayList<>());
            List<String> shownNames = allNames.size() > 5 ? allNames.subList(0, 5) : allNames;
            List<String> letters = new ArrayList<>();
            for (String part : key.split(",")) {
                letters.add(part);
            }

            Map<String, Object> row = new HashMap<>();
            row.put("key", key);
            row.put("label", key.replace(",", "+"));
            row.put("letters", letters);
            row.put("count", count);
            row.put("percent", total == 0 ? 0.0 : Math.round(count * 1000.0 / total) / 10.0);
            row.put("names", shownNames);
            row.put("nameCount", allNames.size());
            row.put("moreNames", Math.max(0, allNames.size() - shownNames.size()));
            combos.add(row);
        }
        model.addAttribute("combos", combos);
        model.addAttribute("total", total);
        model.addAttribute("studentCount", students.size());
        model.addAttribute("topLabel", topKey.isEmpty() ? "—" : topKey.replace(",", "+"));
        model.addAttribute("topCount", topCount);
        return "shelf_new/admin_board";
    }

    private List<String> canonicalChoices(List<String> raw) {
        List<String> result = new ArrayList<>();
        if (raw == null) {
            return result;
        }
        for (String v : raw) {
            if (v == null) {
                continue;
            }
            String s = v.trim().toUpperCase();
            if (s.matches("[ABCD]") && !result.contains(s)) {
                result.add(s);
            }
        }
        result.sort(String::compareTo);
        return result;
    }

    private List<String> splitChoices(String raw) {
        List<String> list = new ArrayList<>();
        if (raw == null || raw.isEmpty()) {
            return list;
        }
        for (String s : raw.split(",")) {
            list.add(s);
        }
        return list;
    }

    private SysUser currentUser(Principal principal) {
        if (principal == null) {
            return null;
        }
        return sysUserMapper.selectOne(new LambdaQueryWrapper<SysUser>()
                .eq(SysUser::getUsername, principal.getName()));
    }

    private Map<String, Object> fail(String message) {
        Map<String, Object> result = new HashMap<>();
        result.put("success", false);
        result.put("message", message);
        return result;
    }
}
