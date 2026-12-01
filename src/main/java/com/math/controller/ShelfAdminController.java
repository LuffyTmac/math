package com.math.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.math.entity.ShelfAnswer;
import com.math.mapper.ShelfAnswerMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * 改一改 · 后台看板：将所有提交一次性查出，在内存中按五种书架组合分成 5 条甬道。
 */
@Controller
@RequestMapping("/shelf/admin")
public class ShelfAdminController {

    @Autowired
    private ShelfAnswerMapper answerMapper;

    @GetMapping("/list")
    public String list(Model model) {
        List<ShelfAnswer> all = answerMapper.selectList(
                new LambdaQueryWrapper<ShelfAnswer>()
                        .orderByDesc(ShelfAnswer::getId));

        List<ShelfAnswer> g1 = new ArrayList<>();
        List<ShelfAnswer> g2 = new ArrayList<>();
        List<ShelfAnswer> g3 = new ArrayList<>();
        List<ShelfAnswer> g4 = new ArrayList<>();
        List<ShelfAnswer> g5 = new ArrayList<>();

        for (ShelfAnswer a : all) {
            if (match(a, 4, 23, 6, 23)) {
                g1.add(a);
            } else if (match(a, 4, 27, 6, 27)) {
                g2.add(a);
            } else if (match(a, 4, 27, 4, 23)) {
                g3.add(a);
            } else if (match(a, 6, 27, 6, 23)) {
                g4.add(a);
            } else {
                g5.add(a);
            }
        }

        List<Map<String, Object>> lanes = new ArrayList<>();
        lanes.add(lane("修改左侧书架每层本数", "左 4 层×23 格 · 右 6 层×23 格", g1));
        lanes.add(lane("修改右侧书架每层本数", "左 4 层×27 格 · 右 6 层×27 格", g2));
        lanes.add(lane("修改左侧书架层数", "左 6 层×27 格 · 右 6 层×23 格", g4));
        lanes.add(lane("修改右侧书架层数", "左 4 层×27 格 · 右 4 层×23 格", g3));
        lanes.add(lane("其他", "其他组合", g5));

        model.addAttribute("lanes", lanes);
        model.addAttribute("total", all.size());
        return "shelf/admin_list";
    }

    private boolean match(ShelfAnswer a, int ll, int lb, int rl, int rb) {
        return Objects.equals(a.getLeftLayers(), ll)
                && Objects.equals(a.getLeftBooks(), lb)
                && Objects.equals(a.getRightLayers(), rl)
                && Objects.equals(a.getRightBooks(), rb);
    }

    private Map<String, Object> lane(String title, String config, List<ShelfAnswer> items) {
        Map<String, Object> lane = new HashMap<>();
        lane.put("title", title);
        lane.put("config", config);
        lane.put("items", items);
        lane.put("count", items.size());
        return lane;
    }
}
