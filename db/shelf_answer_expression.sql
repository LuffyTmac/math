-- 改一改：记录学生写出的算式
ALTER TABLE shelf_answer
    ADD COLUMN expression VARCHAR(500) NULL COMMENT '学生写出的算式' AFTER right_books;