package com.math.util;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * 填空题答案存储：每个空可以配置多个可接受答案。
 * 新格式：[["2","2.0"],["10"]]；兼容旧格式：["2","10"]。
 */
public final class VariationFillAnswerCodec {

    private static final ObjectMapper MAPPER = new ObjectMapper();

    private VariationFillAnswerCodec() {
    }

    public static List<List<String>> decode(String json) {
        if (json == null || json.trim().isEmpty()) {
            return Collections.emptyList();
        }
        try {
            JsonNode root = MAPPER.readTree(json);
            List<List<String>> groups = new ArrayList<>();
            if (root == null || !root.isArray()) {
                return Collections.emptyList();
            }
            for (JsonNode node : root) {
                List<String> group = new ArrayList<>();
                if (node.isArray()) {
                    for (JsonNode v : node) {
                        group.add(v.asText());
                    }
                } else {
                    group.add(node.asText());
                }
                groups.add(group);
            }
            return groups;
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }

    public static String encode(List<List<String>> groups) {
        try {
            return MAPPER.writeValueAsString(groups == null ? Collections.emptyList() : groups);
        } catch (Exception e) {
            return "[]";
        }
    }

    /** 展平为每空一个展示值；一个空有多个答案时用 / 连接。 */
    public static List<String> flatDisplay(List<List<String>> groups) {
        List<String> result = new ArrayList<>();
        if (groups == null) {
            return result;
        }
        for (List<String> group : groups) {
            if (group == null || group.isEmpty()) {
                result.add("");
            } else {
                result.add(String.join(" / ", group));
            }
        }
        return result;
    }

    /** 取每个空的第一个答案（学生答案展示用）。 */
    public static List<String> firstValues(List<List<String>> groups) {
        List<String> result = new ArrayList<>();
        if (groups == null) {
            return result;
        }
        for (List<String> group : groups) {
            result.add(group == null || group.isEmpty() ? "" : group.get(0));
        }
        return result;
    }
}
