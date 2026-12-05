package com.math.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.math.entity.ModuleSwitch;
import com.math.mapper.ModuleSwitchMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;

/**
 * 写一写 / 填一填 / 判一判 的开放开关。
 */
@Service
public class ModuleSwitchService {

    public static final String EQUATION = "EQUATION";
    public static final String FILL = "FILL";
    public static final String JUDGE = "JUDGE";

    private static final List<String[]> DEFINITIONS = Arrays.asList(
            new String[]{EQUATION, "写一写"},
            new String[]{FILL, "填一填"},
            new String[]{JUDGE, "判一判"}
    );

    @Autowired
    private ModuleSwitchMapper mapper;

    public List<ModuleSwitch> listAll() {
        ensureSeeded();
        return mapper.selectList(new LambdaQueryWrapper<ModuleSwitch>()
                .orderByAsc(ModuleSwitch::getId));
    }

    public boolean isEnabled(String code) {
        ModuleSwitch item = find(code);
        return item != null && item.getEnabled() != null && item.getEnabled() == 1;
    }

    public boolean start(String code) {
        ensureSeeded();
        ModuleSwitch item = find(code);
        if (item == null) {
            return false;
        }
        item.setEnabled(1);
        item.setUpdateTime(LocalDateTime.now());
        mapper.updateById(item);
        return true;
    }

    private ModuleSwitch find(String code) {
        if (code == null) {
            return null;
        }
        return mapper.selectOne(new LambdaQueryWrapper<ModuleSwitch>()
                .eq(ModuleSwitch::getModuleCode, code));
    }

    private void ensureSeeded() {
        for (String[] def : DEFINITIONS) {
            Long count = mapper.selectCount(new LambdaQueryWrapper<ModuleSwitch>()
                    .eq(ModuleSwitch::getModuleCode, def[0]));
            if (count != null && count > 0) {
                continue;
            }
            ModuleSwitch item = new ModuleSwitch();
            item.setModuleCode(def[0]);
            item.setModuleName(def[1]);
            item.setEnabled(0);
            item.setUpdateTime(LocalDateTime.now());
            try {
                mapper.insert(item);
            } catch (DuplicateKeyException ignored) {
                // 并发下已被另一个请求插入
            }
        }
    }
}
