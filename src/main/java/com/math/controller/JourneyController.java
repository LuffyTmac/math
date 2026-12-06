package com.math.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.math.entity.EquationAnswer;
import com.math.entity.ShelfAnswer;
import com.math.entity.SysUser;
import com.math.entity.VariationAnswer;
import com.math.entity.VariationQuestion;
import com.math.mapper.EquationAnswerMapper;
import com.math.mapper.ShelfAnswerMapper;
import com.math.mapper.SysUserMapper;
import com.math.mapper.VariationAnswerMapper;
import com.math.mapper.VariationQuestionMapper;
import com.math.service.StudentNavSwitchService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

import java.security.Principal;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * 「我的旅程」：四步 —— 写一写、判一判、填一填、改一改。
 *
 * <p>写一写 / 改一改：有提交即完成；
 * 判一判：所有判断题都提交过；填一填：所有填空题都提交过。</p>
 */
@Controller
public class JourneyController {

    @Autowired
    private EquationAnswerMapper equationAnswerMapper;

    @Autowired
    private ShelfAnswerMapper shelfAnswerMapper;

    @Autowired
    private VariationQuestionMapper variationQuestionMapper;

    @Autowired
    private VariationAnswerMapper variationAnswerMapper;

    @Autowired
    private SysUserMapper sysUserMapper;

    @Autowired
    private StudentNavSwitchService studentNavSwitchService;

    @GetMapping("/journey")
    public String journey(Principal principal, Model model) {
        try {
            if (!studentNavSwitchService.isVisible(StudentNavSwitchService.JOURNEY)) {
                if (studentNavSwitchService.isVisible(StudentNavSwitchService.STUDY)) {
                    return "redirect:/study";
                }
                return "redirect:/waiting";
            }
        } catch (Exception ignored) {
            // 数据异常时保持原流程
        }
        SysUser me = currentUser(principal);

        boolean stepEquation = false;
        boolean stepFill = false;
        boolean stepJudge = false;
        boolean stepShelf = false;
        int fillTotal = 0;
        int fillDone = 0;
        int judgeTotal = 0;
        int judgeDone = 0;

        if (me != null) {
            stepEquation = countEquation(me.getId()) >= 1;
            stepShelf = countShelf(me.getId()) > 0;

            List<VariationQuestion> fillQuestions = variationQuestionMapper.selectList(
                    new LambdaQueryWrapper<VariationQuestion>()
                            .eq(VariationQuestion::getType, "FILL")
                            .orderByAsc(VariationQuestion::getSortOrder)
                            .orderByDesc(VariationQuestion::getId)
                            .last("LIMIT 3"));
            List<VariationQuestion> judgeQuestions = variationQuestionMapper.selectList(
                    new LambdaQueryWrapper<VariationQuestion>()
                            .eq(VariationQuestion::getType, "JUDGE")
                            .orderByAsc(VariationQuestion::getSortOrder)
                            .orderByDesc(VariationQuestion::getId)
                            .last("LIMIT 3"));

            Set<Long> fillIds = new HashSet<>();
            for (VariationQuestion q : fillQuestions) {
                fillIds.add(q.getId());
            }
            Set<Long> judgeIds = new HashSet<>();
            for (VariationQuestion q : judgeQuestions) {
                judgeIds.add(q.getId());
            }
            fillTotal = fillIds.size();
            judgeTotal = judgeIds.size();

            List<VariationAnswer> answers = variationAnswerMapper.selectList(
                    new LambdaQueryWrapper<VariationAnswer>()
                            .eq(VariationAnswer::getStudentId, me.getId()));
            Set<Long> answered = new HashSet<>();
            for (VariationAnswer a : answers) {
                answered.add(a.getQuestionId());
            }
            for (Long id : answered) {
                if (fillIds.contains(id)) {
                    fillDone++;
                }
                if (judgeIds.contains(id)) {
                    judgeDone++;
                }
            }

            stepFill = fillTotal == 0 || fillDone >= fillTotal;
            stepJudge = judgeTotal == 0 || judgeDone >= judgeTotal;
        }

        int doneCount = (stepEquation ? 1 : 0) + (stepFill ? 1 : 0)
                + (stepJudge ? 1 : 0);

        model.addAttribute("me", me);
        model.addAttribute("stepEquation", stepEquation);
        model.addAttribute("stepFill", stepFill);
        model.addAttribute("stepJudge", stepJudge);
        model.addAttribute("stepShelf", stepShelf);
        model.addAttribute("fillTotal", fillTotal);
        model.addAttribute("fillDone", fillDone);
        model.addAttribute("judgeTotal", judgeTotal);
        model.addAttribute("judgeDone", judgeDone);
        model.addAttribute("doneCount", doneCount);
        model.addAttribute("allDone", doneCount == 3);

        // 顺序解锁：写一写 → 填一填 → 判一判
        model.addAttribute("unlocked1", true);
        model.addAttribute("unlocked2", stepEquation);
        model.addAttribute("unlocked3", stepEquation && stepFill);
        model.addAttribute("unlocked4", stepEquation && stepFill && stepJudge);
        return "student/journey";
    }

    private long countEquation(Long studentId) {
        Long count = equationAnswerMapper.selectCount(
                new LambdaQueryWrapper<EquationAnswer>()
                        .eq(EquationAnswer::getStudentId, studentId));
        return count == null ? 0L : count;
    }

    private long countShelf(Long studentId) {
        Long count = shelfAnswerMapper.selectCount(
                new LambdaQueryWrapper<ShelfAnswer>()
                        .eq(ShelfAnswer::getStudentId, studentId));
        return count == null ? 0L : count;
    }

    private SysUser currentUser(Principal principal) {
        if (principal == null) {
            return null;
        }
        return sysUserMapper.selectOne(new LambdaQueryWrapper<SysUser>()
                .eq(SysUser::getUsername, principal.getName()));
    }
}
