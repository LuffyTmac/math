package com.math.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.math.dto.ChoiceAnswer;
import com.math.dto.VariationAnswerForm;
import com.math.entity.EquationAnswer;
import com.math.entity.SysUser;
import com.math.entity.VariationAnswer;
import com.math.entity.VariationQuestion;
import com.math.mapper.EquationAnswerMapper;
import com.math.mapper.SysUserMapper;
import com.math.mapper.VariationAnswerMapper;
import com.math.mapper.VariationQuestionMapper;
import com.math.service.ModuleSwitchService;
import com.math.service.StudentNavSwitchService;
import com.math.util.VariationChoiceCodec;
import com.math.util.VariationFillAnswerCodec;
import com.math.util.VariationValidator;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * 变式练习 · 学生端
 *
 * <p>左侧展示最新的填空题，右侧展示最新的判断题，各 3 道。</p>
 */
@Controller
@RequestMapping("/variation")
public class VariationStudentController {

    private static final int COLUMN_SIZE = 3;

    @Autowired
    private VariationQuestionMapper questionMapper;

    @Autowired
    private VariationAnswerMapper answerMapper;

    @Autowired
    private SysUserMapper sysUserMapper;

    @Autowired
    private EquationAnswerMapper equationAnswerMapper;

    @Autowired
    private ModuleSwitchService moduleSwitchService;

    @Autowired
    private StudentNavSwitchService studentNavSwitchService;

    @Autowired
    private ObjectMapper objectMapper;

    @GetMapping("/learn")
    public String learn(@RequestParam(value = "tab", required = false, defaultValue = "FILL") String tab,
                        Model model, Principal principal) {
        String navRedirect = studentNavSwitchService.journeyHiddenRedirect();
        if (navRedirect != null) return navRedirect;
        List<VariationQuestion> fill = questionMapper.selectList(
                new LambdaQueryWrapper<VariationQuestion>()
                        .eq(VariationQuestion::getType, "FILL")
                        .orderByAsc(VariationQuestion::getSortOrder)
                        .orderByDesc(VariationQuestion::getId)
                        .last("LIMIT " + COLUMN_SIZE));
        List<VariationQuestion> judge = questionMapper.selectList(
                new LambdaQueryWrapper<VariationQuestion>()
                        .eq(VariationQuestion::getType, "JUDGE")
                        .orderByAsc(VariationQuestion::getSortOrder)
                        .orderByDesc(VariationQuestion::getId)
                        .last("LIMIT " + COLUMN_SIZE));

        // 该学生已提交过的题目 id，前端据此显示「已提交答案」
        SysUser me = currentUser(principal);
        Set<Long> submittedIds = new HashSet<>();
        Map<Long, String> myAnswers = new HashMap<>();
        if (me != null) {
            List<VariationAnswer> mine = answerMapper.selectList(
                    new LambdaQueryWrapper<VariationAnswer>()
                            .eq(VariationAnswer::getStudentId, me.getId())
                            .orderByDesc(VariationAnswer::getId));
            Map<Long, VariationQuestion> questionOf = new HashMap<>();
            for (VariationQuestion q : fill) {
                questionOf.put(q.getId(), q);
            }
            for (VariationQuestion q : judge) {
                questionOf.put(q.getId(), q);
            }

            for (VariationAnswer a : mine) {
                if (myAnswers.containsKey(a.getQuestionId())) {
                    continue;
                }
                submittedIds.add(a.getQuestionId());
                VariationQuestion q = questionOf.get(a.getQuestionId());
                if (q == null) {
                    continue;
                }
                if ("FILL".equals(q.getType())) {
                    myAnswers.put(a.getQuestionId(), String.join("、", parseAnswers(a.getAnswer())));
                } else if ("JUDGE".equals(q.getType())) {
                    myAnswers.put(a.getQuestionId(), VariationValidator.judgeText(a.getAnswer()));
                }
            }
        }

        // 判断题需要先完成填空题
        boolean fillAllDone = true;
        for (VariationQuestion q : fill) {
            if (!submittedIds.contains(q.getId())) {
                fillAllDone = false;
                break;
            }
        }
        boolean judgeAllDone = true;
        for (VariationQuestion q : judge) {
            if (!submittedIds.contains(q.getId())) {
                judgeAllDone = false;
                break;
            }
        }

        boolean judgeMode = "JUDGE".equalsIgnoreCase(tab);
        boolean writeDone = me != null && countEquation(me.getId()) >= 1;

        // 顺序限制：写一写 → 填一填 → 判一判，直接输入地址也不能跳步
        if (!writeDone) {
            return "redirect:/journey";
        }
        if (judgeMode && !fillAllDone) {
            return "redirect:/journey";
        }

        model.addAttribute("mode", judgeMode ? "JUDGE" : "FILL");
        model.addAttribute("pageTitle", judgeMode ? "判一判" : "填一填");
        model.addAttribute("introText", judgeMode
                ? "判断下面的算式是否正确，正确的选“<span class='sym-ok'>√</span>”，错误的选“<span class='sym-bad'>×</span>”，（人教版四年级下册P37做一做第1题）"
                : "根据算式，运用分配律填空。");
        model.addAttribute("fillQuestions", fill);
        model.addAttribute("judgeQuestions", judge);
        model.addAttribute("judgeUnlocked", fillAllDone);
        model.addAttribute("pageDone", judgeMode ? judgeAllDone : fillAllDone);

        model.addAttribute("submittedIds", submittedIds);
        model.addAttribute("myAnswers", myAnswers);
        return "variation/learn";
    }

    @PostMapping("/submit")
    @ResponseBody
    public Map<String, Object> submit(@RequestBody VariationAnswerForm form, Principal principal) {
        if (form.getQuestionId() == null) {
            return fail("题目信息丢失，刷新后再试～");
        }
        VariationQuestion question = questionMapper.selectById(form.getQuestionId());
        if (question == null) {
            return fail("题目不存在，刷新后再试～");
        }

        // 后台「开始」开关未打开时，不允许提交
        String moduleCode = "FILL".equals(question.getType())
                ? ModuleSwitchService.FILL : ModuleSwitchService.JUDGE;
        if (!moduleSwitchService.isEnabled(moduleCode)) {
            return fail("等一会儿再开始答题哦");
        }

        // 顺序限制：必须先写一写；判断题还必须先完成填一填
        SysUser me = currentUser(principal);
        if (me == null) {
            return fail("请先登录后再提交～");
        }
        if (countEquation(me.getId()) < 1) {
            return fail("请先完成「写一写」哦～");
        }
        if (!"FILL".equals(question.getType()) && !allFillQuestionsDone(me.getId())) {
            return fail("请先完成「填一填」哦～");
        }

        // 每题只能提交一次
        Long done = answerMapper.selectCount(new LambdaQueryWrapper<VariationAnswer>()
                .eq(VariationAnswer::getStudentId, me.getId())
                .eq(VariationAnswer::getQuestionId, question.getId()));
        if (done != null && done > 0) {
            return fail("你已经提交过答案啦～");
        }
        boolean correct;
        String storedAnswer;

        if ("FILL".equals(question.getType())) {
            List<List<String>> correctGroups = VariationFillAnswerCodec.decode(question.getAnswer());
            List<String> studentAnswers = new ArrayList<>();
            if (form.getAnswers() != null) {
                for (String a : form.getAnswers()) {
                    studentAnswers.add(VariationValidator.normalize(a));
                }
            }
            correct = VariationValidator.checkFillGroups(correctGroups, studentAnswers);
            storedAnswer = toJson(studentAnswers);
        } else if ("CHOICE".equals(question.getType())) {
            ChoiceAnswer choice = VariationChoiceCodec.decode(question.getAnswer());
            Integer idx = form.getChoiceAnswer();
            if (idx == null || idx < 0 || idx >= choice.getOptions().size()) {
                return fail("请选择一个选项～");
            }
            correct = idx == choice.getCorrect();
            storedAnswer = String.valueOf(idx);
        } else {
            String studentAnswer = "FALSE".equalsIgnoreCase(form.getJudgeAnswer()) ? "FALSE" : "TRUE";
            correct = VariationValidator.checkJudge(question.getAnswer(), studentAnswer);
            storedAnswer = studentAnswer;
        }

        VariationAnswer record = new VariationAnswer();
        record.setQuestionId(question.getId());
        record.setAnswer(storedAnswer);
        record.setCorrect(correct ? 1 : 0);
        if (me != null) {
            record.setStudentId(me.getId());
            record.setStudentName(StringUtils.hasText(me.getNickname()) ? me.getNickname() : me.getUsername());
        }
        answerMapper.insert(record);

        // 学生端不展示对错，只提示提交成功；是否正确由后台记录，供后续使用
        Map<String, Object> result = new HashMap<>();
        result.put("success", true);
        result.put("message", "提交成功！");
        return result;
    }

    private String choiceAnswerText(VariationQuestion q, String studentAnswer) {
        try {
            int idx = Integer.parseInt(studentAnswer == null ? "" : studentAnswer.trim());
            ChoiceAnswer choice = VariationChoiceCodec.decode(q.getAnswer());
            if (idx >= 0 && idx < choice.getOptions().size()) {
                return VariationChoiceCodec.letter(idx) + ". "
                        + VariationChoiceCodec.optionText(choice.getOptions().get(idx));
            }
        } catch (NumberFormatException ignored) {
            // 忽略
        }
        return studentAnswer == null ? "" : studentAnswer;
    }

    private long countEquation(Long studentId) {
        Long count = equationAnswerMapper.selectCount(
                new LambdaQueryWrapper<EquationAnswer>()
                        .eq(EquationAnswer::getStudentId, studentId));
        return count == null ? 0L : count;
    }

    private boolean allFillQuestionsDone(Long studentId) {
        List<VariationQuestion> fill = questionMapper.selectList(
                new LambdaQueryWrapper<VariationQuestion>()
                        .eq(VariationQuestion::getType, "FILL")
                        .orderByAsc(VariationQuestion::getSortOrder)
                        .orderByDesc(VariationQuestion::getId)
                        .last("LIMIT " + COLUMN_SIZE));
        if (fill.isEmpty()) {
            return true;
        }
        List<VariationAnswer> answers = answerMapper.selectList(
                new LambdaQueryWrapper<VariationAnswer>()
                        .eq(VariationAnswer::getStudentId, studentId));
        Set<Long> answered = new HashSet<>();
        for (VariationAnswer a : answers) {
            answered.add(a.getQuestionId());
        }
        for (VariationQuestion q : fill) {
            if (!answered.contains(q.getId())) {
                return false;
            }
        }
        return true;
    }
    private List<String> parseAnswers(String json) {
        return VariationFillAnswerCodec.flatDisplay(VariationFillAnswerCodec.decode(json));
    }

    private String toJson(List<String> list) {
        try {
            return objectMapper.writeValueAsString(list);
        } catch (Exception e) {
            return "[]";
        }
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
