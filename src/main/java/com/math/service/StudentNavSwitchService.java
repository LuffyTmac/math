package com.math.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.math.entity.StudentNavSwitch;
import com.math.mapper.StudentNavSwitchMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class StudentNavSwitchService {

    public static final String JOURNEY = "JOURNEY";
    public static final String STUDY = "STUDY";

    private static final List<String[]> DEFINITIONS = Arrays.asList(
            new String[]{JOURNEY, "我的旅程"},
            new String[]{STUDY, "模拟练习"}
    );

    @Autowired
    private StudentNavSwitchMapper mapper;

    public Map<String, Boolean> visibleMap() {
        ensureSeeded();
        Map<String, Boolean> result = new LinkedHashMap<>();
        for (String[] def : DEFINITIONS) {
            result.put(def[0], true);
        }
        List<StudentNavSwitch> list = mapper.selectList(new LambdaQueryWrapper<StudentNavSwitch>()
                .orderByAsc(StudentNavSwitch::getId));
        for (StudentNavSwitch item : list) {
            result.put(item.getNavCode(), item.getVisible() != null && item.getVisible() == 1);
        }
        return result;
    }

    /** 我的旅程被隐藏时，返回应跳转的地址；仍展示时返回 null。 */
    public String journeyHiddenRedirect() {
        try {
            Map<String, Boolean> map = visibleMap();
            if (Boolean.TRUE.equals(map.get(JOURNEY))) {
                return null;
            }
            return Boolean.TRUE.equals(map.get(STUDY)) ? "redirect:/study" : "redirect:/waiting";
        } catch (Exception e) {
            return null;
        }
    }

    public boolean isVisible(String code) {
        Map<String, Boolean> map = visibleMap();
        return Boolean.TRUE.equals(map.get(code));
    }

    public boolean bothHidden() {
        Map<String, Boolean> map = visibleMap();
        return !Boolean.TRUE.equals(map.get(JOURNEY)) && !Boolean.TRUE.equals(map.get(STUDY));
    }

    public String defaultStudentPath() {
        Map<String, Boolean> map = visibleMap();
        if (Boolean.TRUE.equals(map.get(JOURNEY))) {
            return "/journey";
        }
        if (Boolean.TRUE.equals(map.get(STUDY))) {
            return "/study";
        }
        return "/waiting";
    }

    public void toggle(String code) {
        ensureSeeded();
        StudentNavSwitch item = find(code);
        if (item == null) {
            return;
        }
        item.setVisible(item.getVisible() != null && item.getVisible() == 1 ? 0 : 1);
        item.setUpdateTime(LocalDateTime.now());
        mapper.updateById(item);
    }

    private StudentNavSwitch find(String code) {
        if (code == null) {
            return null;
        }
        return mapper.selectOne(new LambdaQueryWrapper<StudentNavSwitch>()
                .eq(StudentNavSwitch::getNavCode, code));
    }

    private void ensureSeeded() {
        for (String[] def : DEFINITIONS) {
            Long count = mapper.selectCount(new LambdaQueryWrapper<StudentNavSwitch>()
                    .eq(StudentNavSwitch::getNavCode, def[0]));
            if (count != null && count > 0) {
                continue;
            }
            StudentNavSwitch item = new StudentNavSwitch();
            item.setNavCode(def[0]);
            item.setNavName(def[1]);
            item.setVisible(1);
            item.setUpdateTime(LocalDateTime.now());
            try {
                mapper.insert(item);
            } catch (DuplicateKeyException ignored) {
                // 并发下已插入
            }
        }
    }
}
